from faster_whisper import WhisperModel
import os

_model = None

def get_whisper_model():
    global _model

    if _model is None:
        print("Loading Faster-Whisper model...")
        _model = WhisperModel(
            "base",
            device="cpu",
            compute_type="int8"
        )
        print("Whisper model loaded successfully!")

    return _model


def transcribe_audio(audio_path):
    if not os.path.exists(audio_path):
        raise FileNotFoundError("Audio file not found.")

    model = get_whisper_model()

    segments, info = model.transcribe(
        audio_path,
        beam_size=5,
        vad_filter=True
    )

    transcript = " ".join(
        segment.text.strip() for segment in segments
    ).strip()

    return {
        "transcript": transcript,
        "language": info.language,
        "language_probability": round(info.language_probability, 3)
    }
