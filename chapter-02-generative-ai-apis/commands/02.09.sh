# Example commands from the book (section 2.9).
# Run step by step, adapting to your environment; this is not a ready-made script to run all at once.

# --- 2.9.4 Audio: Whisper and transcription
ffmpeg -i meeting.mp4 -vn -ac 1 -ar 16000 -b:a 48k meeting.mp3                # extracts light mono audio
ffmpeg -i meeting.mp3 -f segment -segment_time 600 -c copy part_%03d.mp3     # 10-minute chunks

# --- 2.9.5 Video
ffmpeg -i video.mp4 -vf "fps=1/5,scale=768:-1" frames/f_%04d.jpg   # 1 frame every 5 s
ffmpeg -i video.mp4 -vn -ac 1 -ar 16000 audio.mp3
