import {
  HttpException,
  HttpStatus,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let mockResponse: {
    status: jest.Mock;
    json: jest.Mock;
  };
  let mockHost: {
    switchToHttp: jest.Mock;
  };

  beforeEach(() => {
    filter = new HttpExceptionFilter();

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    mockHost = {
      switchToHttp: jest.fn().mockReturnValue({
        getResponse: () => mockResponse,
        getRequest: () => ({ url: '/test' }),
      }),
    };
  });

  it('should handle HttpException with string message', () => {
    const exception = new HttpException('Not Found', HttpStatus.NOT_FOUND);

    filter.catch(exception, mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message: 'Not Found',
      error: 'Error',
    });
  });

  it('should handle BadRequestException', () => {
    const exception = new BadRequestException('Invalid input');

    filter.catch(exception, mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid input',
      error: 'Bad Request',
    });
  });

  it('should handle UnauthorizedException', () => {
    const exception = new UnauthorizedException('Unauthorized');

    filter.catch(exception, mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message: 'Unauthorized',
      error: 'Unauthorized',
    });
  });

  it('should handle NotFoundException', () => {
    const exception = new NotFoundException('User not found');

    filter.catch(exception, mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(404);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message: 'User not found',
      error: 'Not Found',
    });
  });

  it('should handle class-validator errors (array of messages)', () => {
    const exception = new BadRequestException({
      statusCode: 400,
      message: [
        'phone must be a valid Indian number (+91XXXXXXXXXX)',
        'phone must be a string',
      ],
      error: 'Bad Request',
    });

    filter.catch(exception, mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message:
        'phone must be a valid Indian number (+91XXXXXXXXXX), phone must be a string',
      error: 'Bad Request',
    });
  });

  it('should handle unknown exceptions with 500 and generic message', () => {
    const exception = new Error('Database connection failed');

    filter.catch(exception, mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
  });

  it('should not leak stack traces for unknown exceptions', () => {
    const exception = new Error('secret database error');

    filter.catch(exception, mockHost as never);

    const jsonArg = mockResponse.json.mock.calls[0][0];
    expect(jsonArg.message).toBe('Internal server error');
    expect(jsonArg).not.toHaveProperty('stack');
  });

  it('should handle non-Error unknown exceptions', () => {
    filter.catch('string error', mockHost as never);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
  });
});
