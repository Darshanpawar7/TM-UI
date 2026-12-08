import { GlobalErrorHandler } from './global-error-handler.service';

describe('GlobalErrorHandler', () => {
  it('should re-throw the error', () => {
    const handler = new GlobalErrorHandler();
    const err = new Error('boom');
    expect(() => handler.handleError(err)).toThrow(err);
  });
});
