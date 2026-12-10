export const securityGlyphs={
  surveillance:['M3 7h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z','m16 11 5-3v8l-5-3','M7 17v3h7'],
  biometric:['M3 12a9 9 0 0 1 18 0v2','M6 12a6 6 0 0 1 12 0v4c0 2-.4 4-1.1 5.5','M9 12a3 3 0 0 1 6 0v3c0 2.5-.4 5-1.2 7','M12 12v3c0 2.4-.5 4.6-1.5 6.5','M6 15c0 1.4-.3 2.5-.9 3.7','M21 17l-.3 2'],
} as const;
export type SecurityGlyph='check'|keyof typeof securityGlyphs;
