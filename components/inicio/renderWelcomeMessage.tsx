import React from 'react';
import { parseWelcomeMessageSegments } from './inicioWelcomeMessages';

export const renderFormattedWelcomeMessage = (
  text: string,
  accentTextClass: string,
  accentColorHex?: string
): React.ReactNode => {
  const segments = parseWelcomeMessageSegments(text);
  return segments.map((seg, idx) => {
    if (seg.kind === 'accent') {
      return (
        <strong
          key={idx}
          className={`font-extrabold ${accentTextClass}`}
          style={accentColorHex ? { color: accentColorHex } : undefined}
        >
          {seg.text}
        </strong>
      );
    }
    if (seg.kind === 'bold') {
      return (
        <strong key={idx} className="font-extrabold text-slate-950">
          {seg.text}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
  });
};
