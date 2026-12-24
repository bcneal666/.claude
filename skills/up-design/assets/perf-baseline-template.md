# Performance baseline

Updated: {{DATETIME}}
Source report: reports/{{REPORT_FILE}}

<!-- Record only repeatable metrics. When the measurement method changes, say so in the notes so numbers are not compared directly with old ones. -->

## Measurement method

<!-- e.g. Chrome DevTools Performance, CPU 4x slowdown, page /dashboard. Add the build type (dev server or production build): resource bytes are recorded and compared only within the same type. -->

## Metrics

| Page / component | Metric                                                  | Value | Notes |
| ---------------- | ------------------------------------------------------- | ----- | ----- |
|                  | Dropped frames during animation                         |       |       |
|                  | Longest frame (ms)                                      |       |       |
|                  | Animations triggering layout                            |       |       |
|                  | Animated properties other than transform / opacity      |       |       |
|                  | Layout shift score on load (unthrottled lower bound)    |       |       |
|                  | Requests (count)                                        |       |       |
|                  | Font files / font families                              |       |       |
|                  | Oversized images (natural > 2.2× shown)                 |       |       |
|                  | Images without width/height or aspect-ratio             |       |       |
|                  | Upscaled images (shown × DPR > 1.33× natural)           |       |       |
|                  | Largest image KiB / font KiB (production build only)    |       |       |
|                  | Transfer KiB: JS / CSS / images (production build only) |       |       |
