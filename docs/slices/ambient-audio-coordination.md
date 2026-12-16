# Ambient sound ownership

Together's explicit Play brown noise action claims the existing foreground audio lease. Replacing it with another audio activity stops the noise and explains why; it never restarts automatically. The shared controls expose a stop-only ambient activity, starting versus playing status, and retain the existing volume binding. Ambient noise has no meaningful playback-speed control.

Preference off, current start failure, shared stop and unmount close the context and release both ownership and volume bindings. Each context has its own identity: a late resume rejection from an older context cannot stop a newly started noise source.

Verification: Together component suite, 4 tests passed with fake AudioContext only. Tests cover explicit claim, replacement, explicit restart, stale resume rejection, shared stop, current failure, preference off and unmount. No real audio, microphone, models or learner data used. Integrated full frontend suite, production build/typecheck, targeted ESLint and the isolated ambient↔test-tone browser journey passed. Independent code and pedagogy reviews found no blockers or majors. Physical device audibility remains unverified.

## Bird sounds, 2026-12-16

Owner request. Settings offers Bird sounds beside Brown noise; Off stays the default and nothing starts without Play.
The browser makes a 48-second stereo loop of invented calls with quiet gaps (`features/sensory/ambientSound.ts`). No
recording, download or licence is involved, and the calls are not meant to be real species. Choosing another sound
while one plays stops it; the new one waits for Play. No study of bird sounds and focus was reviewed, so no benefit
is claimed. Varying calls may distract more than steady noise.
