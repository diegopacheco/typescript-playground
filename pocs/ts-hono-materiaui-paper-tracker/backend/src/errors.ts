export class AppError extends Error {
  constructor(readonly status: 400 | 404 | 502, message: string) {
    super(message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, message);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

export class UpstreamError extends AppError {
  constructor(message: string) {
    super(502, message);
  }
}
