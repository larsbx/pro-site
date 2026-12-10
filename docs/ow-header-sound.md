# OW header sound

The header's existing home link plays a short synthesized "Ow!" on activation. No autoplay, external request or speech-service dependency is used. The clip is 0.31 seconds, generated locally with FFmpeg's Flite voice `slt` and encoded as mono MP3. Normal pages load `assets/ow.mp3`; the standalone preview uses an identical embedded copy in `assets/site.js`. The regression test checks byte identity.

On a same-document home link the browser navigates normally while the audio plays. On an ordinary cross-page activation it navigates at the end of the clip, or immediately on playback failure (with a 900 ms upper bound). Keyboard and modified link activations retain normal link semantics; repeated activations restart the clip. No setting, recording or tracking is added.
