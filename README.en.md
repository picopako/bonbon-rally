# Bonbon Rally for PICO

[中文](README.md) | English

**[Play on GitHub Pages](https://picopako.github.io/bonbon-rally/)**

Open the link in your PICO browser, sit facing forward, and select **开始比赛** (Start race). Allow immersive mode and hand tracking when prompted. You can also play on desktop or mobile. The game starts in standard mode if immersive play is unavailable or permission is denied.

## Drive with your hands

| Action | Gesture |
| --- | --- |
| Start and accelerate | Hold both fists level in front of your chest for half a second. Keeping both fists closed gives you full throttle by default. |
| Steer | Lower your left fist to turn left or your right fist to turn right. Level your fists to straighten out. |
| Drift | While turning above 58 km/h with the wheels on the ground, raise or lower both fists together by about 10 cm. When the ring turns gold, return to the original height for a boost. |
| Brake | Open either hand. |
| Exit | Turn your head to aim the reticle at the top-right exit button for 1.5 seconds. |

Use **全空间 · 设置** (Immersive settings) to adjust grip detection, steering, drift distance, stereo separation, and render scale. In standard mode, use the arrow keys or touch controls to drive and Space to drift. On supported headsets, select **全空间** between Brake and Drift to switch modes mid-race. Close both fists to resume.

## Credits and development

Thanks to [@lxfater](https://x.com/lxfater) for creating the original [Bonbon Rally](https://github.com/lxfater/bonbon-rally). This fork adds WebXR stereo rendering, hand controls, and a virtual steering wheel.

GitHub Pages publishes the [pico-fullspace branch](https://github.com/picopako/bonbon-rally/tree/pico-fullspace). See the [PICO setup notes (Chinese)](https://github.com/picopako/bonbon-rally/blob/pico-fullspace/PICO.md) for local testing.
