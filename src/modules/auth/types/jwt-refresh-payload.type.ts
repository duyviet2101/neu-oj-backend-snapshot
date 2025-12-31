export type JwtRefreshPayloadType = {
  id: string;
  sessionId: string;
  iat: number;
  exp: number;
};
