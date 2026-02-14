import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { validateScreeningResult } from '@manasbridge/shared';
import type { ScreeningType, Severity } from '@manasbridge/shared';
import { ScreeningEntity, ScreeningDocument } from './schemas/screening.schema';
import { CreateScreeningDto } from './dto/create-screening.dto';
import { SCREENING_CREATED_EVENT } from './events/screening-created.event';
import type { ScreeningCreatedEvent } from './events/screening-created.event';
import { UsersService } from '../users/users.service';
import type { UserDocument } from '../users/schemas/user.schema';

export interface TrendsScoreEntry {
  screening_id: Types.ObjectId;
  screening_type: ScreeningType;
  total_score: number;
  severity: Severity;
  created_at: Date;
}

export interface TrendsSeverityEntry {
  severity: Severity;
  count: number;
}

export interface TrendsResult {
  scores_over_time: TrendsScoreEntry[];
  severity_distribution: TrendsSeverityEntry[];
  average_duration: number;
  total_screenings: number;
}

const EMIT_SEVERITIES: ReadonlySet<string> = new Set([
  'moderate',
  'moderately_severe',
  'severe',
]);

@Injectable()
export class ScreeningsService {
  private readonly logger = new Logger(ScreeningsService.name);

  constructor(
    @InjectModel(ScreeningEntity.name)
    private readonly screeningModel: Model<ScreeningDocument>,
    private readonly usersService: UsersService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(
    userId: string,
    dto: CreateScreeningDto,
    user: UserDocument,
  ): Promise<ScreeningDocument> {
    const validation = validateScreeningResult(
      dto.screening_type as ScreeningType,
      dto.responses,
      dto.total_score,
      dto.severity as Severity,
      dto.safety_flag,
    );

    if (!validation.valid) {
      this.logger.warn(
        `Score mismatch for user ${userId}: ` +
        `client total=${dto.total_score}, server total=${validation.computed_total}, ` +
        `client severity=${dto.severity}, server severity=${validation.severity}`,
      );
    }

    const screening = new this.screeningModel({
      user_id: new Types.ObjectId(userId),
      screening_type: dto.screening_type,
      responses: dto.responses,
      total_score: validation.computed_total,
      severity: validation.severity,
      safety_flag: validation.safety_flag,
      recommended_action: validation.recommended_action,
      language: dto.language,
      session_duration_seconds: dto.session_duration_seconds,
      created_at: new Date(),
    });

    const saved = await screening.save();

    await this.usersService.updateLastScreeningAt(userId);

    if (validation.safety_flag || EMIT_SEVERITIES.has(validation.severity)) {
      const event: ScreeningCreatedEvent = { screening: saved, user };
      this.eventEmitter.emit(SCREENING_CREATED_EVENT, event);
    }

    return saved;
  }

  async findAllByUser(
    userId: string,
    offset: number = 0,
    limit: number = 20,
  ): Promise<{ screenings: ScreeningDocument[]; total: number }> {
    const userObjectId = new Types.ObjectId(userId);

    const [screenings, total] = await Promise.all([
      this.screeningModel
        .find({ user_id: userObjectId })
        .sort({ created_at: -1 })
        .skip(offset)
        .limit(limit)
        .exec(),
      this.screeningModel.countDocuments({ user_id: userObjectId }).exec(),
    ]);

    return { screenings, total };
  }

  async findById(screeningId: string, userId: string): Promise<ScreeningDocument> {
    const screening = await this.screeningModel.findById(screeningId).exec();

    if (!screening) {
      throw new NotFoundException('Screening not found');
    }

    if (screening.user_id.toString() !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return screening;
  }

  async getTrends(userId: string): Promise<TrendsResult> {
    const userObjectId = new Types.ObjectId(userId);

    const [result] = await this.screeningModel.aggregate<{
      scores_over_time: Array<{
        screening_id: Types.ObjectId;
        screening_type: ScreeningType;
        total_score: number;
        severity: Severity;
        created_at: Date;
      }>;
      severity_distribution: Array<{
        severity: Severity;
        count: number;
      }>;
      stats: Array<{
        average_duration: number;
        total_screenings: number;
      }>;
    }>([
      { $match: { user_id: userObjectId } },
      {
        $facet: {
          scores_over_time: [
            { $sort: { created_at: 1 } },
            {
              $project: {
                screening_id: '$_id',
                screening_type: 1,
                total_score: 1,
                severity: 1,
                created_at: 1,
                _id: 0,
              },
            },
          ],
          severity_distribution: [
            { $group: { _id: '$severity', count: { $sum: 1 } } },
            { $project: { severity: '$_id', count: 1, _id: 0 } },
          ],
          stats: [
            {
              $group: {
                _id: null,
                average_duration: { $avg: '$session_duration_seconds' },
                total_screenings: { $sum: 1 },
              },
            },
            { $project: { _id: 0, average_duration: 1, total_screenings: 1 } },
          ],
        },
      },
    ]);

    if (!result) {
      return {
        scores_over_time: [],
        severity_distribution: [],
        average_duration: 0,
        total_screenings: 0,
      };
    }

    const stats = result.stats[0];

    return {
      scores_over_time: result.scores_over_time,
      severity_distribution: result.severity_distribution,
      average_duration: stats?.average_duration ?? 0,
      total_screenings: stats?.total_screenings ?? 0,
    };
  }
}
