import QRCodeLib from 'qrcode';
import { useMemo } from 'react';
import { View } from 'react-native';

type Props = { value: string; size: number; color?: string };

/**
 * Draws a QR code with plain Views (no extra native library needed in Expo Go).
 * Dark squares next to each other in a row are drawn as one long block.
 */
export function QRCode({ value, size, color = '#29243A' }: Props) {
  const rows = useMemo(() => {
    const qr = QRCodeLib.create(value, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const runs: { row: number; start: number; length: number }[] = [];
    for (let row = 0; row < count; row++) {
      let col = 0;
      while (col < count) {
        if (qr.modules.get(row, col)) {
          const start = col;
          while (col < count && qr.modules.get(row, col)) col++;
          runs.push({ row, start, length: col - start });
        } else {
          col++;
        }
      }
    }
    return { count, runs };
  }, [value]);

  const quiet = 4; // white border around the code, needed by scanners
  const cell = size / (rows.count + quiet * 2);

  return (
    <View style={{ width: size, height: size, backgroundColor: '#FFFFFF' }}>
      {rows.runs.map((run) => (
        <View
          key={`${run.row}-${run.start}`}
          style={{
            position: 'absolute',
            top: (run.row + quiet) * cell,
            left: (run.start + quiet) * cell,
            width: run.length * cell + 0.5, // +0.5 hides hairline gaps
            height: cell + 0.5,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}
