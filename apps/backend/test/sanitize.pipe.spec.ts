import { SanitizePipe } from '../src/common/pipes/sanitize.pipe';
import type { ArgumentMetadata } from '@nestjs/common';

describe('SanitizePipe', () => {
  let pipe: SanitizePipe;

  beforeEach(() => {
    pipe = new SanitizePipe();
  });

  const bodyMeta: ArgumentMetadata = { type: 'body', metatype: Object, data: '' };
  const paramMeta: ArgumentMetadata = { type: 'param', metatype: String, data: 'id' };
  const queryMeta: ArgumentMetadata = { type: 'query', metatype: String, data: 'q' };

  describe('body payloads', () => {
    it('should strip script tags from strings', () => {
      const result = pipe.transform('<script>alert("xss")</script>Hello', bodyMeta);
      expect(result).toBe('&lt;script&gt;alert("xss")&lt;/script&gt;Hello');
    });

    it('should strip HTML tags from strings', () => {
      const result = pipe.transform('<img src=x onerror=alert(1)>', bodyMeta);
      expect(result).not.toContain('onerror');
    });

    it('should sanitize nested object string values', () => {
      const input = {
        name: '<b>bold</b>',
        profile: {
          bio: '<script>xss</script>clean',
        },
      };
      const result = pipe.transform(input, bodyMeta) as Record<string, unknown>;
      expect(result['name']).not.toContain('onerror');
      const profile = result['profile'] as Record<string, unknown>;
      expect(profile['bio']).toContain('clean');
      expect(profile['bio']).not.toContain('<script>');
    });

    it('should sanitize strings inside arrays', () => {
      const input = ['<script>x</script>', 'safe'];
      const result = pipe.transform(input, bodyMeta) as string[];
      expect(result[0]).not.toContain('<script>');
      expect(result[1]).toBe('safe');
    });

    it('should pass through numbers and booleans unchanged', () => {
      const input = { count: 42, active: true, label: '<b>x</b>' };
      const result = pipe.transform(input, bodyMeta) as Record<string, unknown>;
      expect(result['count']).toBe(42);
      expect(result['active']).toBe(true);
    });

    it('should handle null and undefined values', () => {
      const input = { a: null, b: undefined };
      const result = pipe.transform(input, bodyMeta) as Record<string, unknown>;
      expect(result['a']).toBeNull();
      expect(result['b']).toBeUndefined();
    });

    it('should handle empty string', () => {
      const result = pipe.transform('', bodyMeta);
      expect(result).toBe('');
    });
  });

  describe('non-body payloads', () => {
    it('should pass through param values untouched', () => {
      const malicious = '<script>alert(1)</script>';
      const result = pipe.transform(malicious, paramMeta);
      expect(result).toBe(malicious);
    });

    it('should pass through query values untouched', () => {
      const malicious = '<img src=x onerror=alert(1)>';
      const result = pipe.transform(malicious, queryMeta);
      expect(result).toBe(malicious);
    });
  });
});
