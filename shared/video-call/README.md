# Video call room and whiteboard

Shared by skill swaps now, and by mentoring live classes and project group calls in Part 2.

Built so far (front end):

- `call-experience.tsx` lobby, call and feedback, in that order
- `call-lobby.tsx` camera preview, mic test, device choice before joining
- `call-room.tsx` the call: layouts, screen share, chat, agenda, notes, people, reactions, raised hand, captions, recording indicator, shortcuts
- `call-whiteboard.tsx` drawing board
- `call-feedback.tsx` rating and marking the session complete
- `use-local-media.ts` your camera, microphone and screen share (real browser devices)

Still sample data: the other person, their video and audio, captions and chat sync (`sample-data.ts`).
The call backend (for example WebRTC through a provider) replaces those.
