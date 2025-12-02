import cv2
from pathlib import Path

class VideoFrameExtractor:
    def __init__(self, video_path, num_frames=10):
        """
        video_path: full path to video file
        num_frames: number of frames to extract
        """

        cleaned_path = video_path.replace("\\", "/")

        self.video_path = Path(cleaned_path).resolve()

        self.num_frames = num_frames
        self.output_folder = self.video_path.parent / "frames"  # frames folder inside video's folder
        self.output_folder.mkdir(parents=True, exist_ok=True)

    def extract_frames(self):
        # Final safe path for OpenCV
        video_path = str(self.video_path.as_posix())

        cap = cv2.VideoCapture(video_path, cv2.CAP_FFMPEG)


        if not cap.isOpened():
            print(f"Error: Could not open video {self.video_path}")
            return
        
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        interval = max(total_frames // self.num_frames, 1)
        frame_indices = [i * interval for i in range(self.num_frames)]

        for idx, frame_no in enumerate(frame_indices):
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
            ret, frame = cap.read()
            if ret:
                frame_filename = self.output_folder / f"frame_{idx+1}.png"
                cv2.imwrite(str(frame_filename), frame)
                print(f"Saved {frame_filename}")
            else:
                print(f"Warning: Could not read frame {frame_no}")

        cap.release()
        print(f"Finished processing {self.video_path.name}")

if __name__ == "__main__":
    import sys

    raw_video_path = sys.argv[1]
    
    safe_video_path = raw_video_path.replace("\\", "/")

    num_frames = int(sys.argv[2]) if len(sys.argv) > 2 else 15

    extractor = VideoFrameExtractor(safe_video_path, num_frames)
    extractor.extract_frames()
