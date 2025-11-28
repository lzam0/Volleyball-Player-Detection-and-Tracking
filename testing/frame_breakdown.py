import cv2
from pathlib import Path

class VideoFrameExtractor:
    def __init__(self, videos_folder=None, output_root=None, num_frames=10):
        """
        videos_folder: folder containing videos (default: same folder as script)
        output_root: root folder to save frames (default: dataset/frames in script folder)
        num_frames: number of frames to extract per video
        """
        self.script_dir = Path(__file__).parent.resolve()
        self.videos_folder = Path(videos_folder) if videos_folder else self.script_dir
        self.output_root = Path(output_root) if output_root else self.script_dir / 'dataset' / 'frames'
        self.num_frames = num_frames
        self.output_root.mkdir(parents=True, exist_ok=True)

    def extract_frames_from_video(self, video_path):
        video_name = video_path.stem
        output_folder = self.output_root / video_name
        output_folder.mkdir(exist_ok=True)

        cap = cv2.VideoCapture(str(video_path))
        if not cap.isOpened():
            print(f"Error: Could not open video {video_path}")
            return

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        interval = max(total_frames // self.num_frames, 1)
        frame_indices = [i * interval for i in range(self.num_frames)]

        for idx, frame_no in enumerate(frame_indices):
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
            ret, frame = cap.read()
            if ret:
                frame_filename = output_folder / f"frame_{idx+1}.png"
                cv2.imwrite(str(frame_filename), frame)
                print(f"Saved {frame_filename}")
            else:
                print(f"Warning: Could not read frame {frame_no}")

        cap.release()
        print(f"Finished processing {video_name}")

    def process_all_videos(self):
        print(f"Scanning folder: {self.videos_folder.resolve()}")
        video_files = [f for f in self.videos_folder.glob("*") 
                       if f.suffix.lower() in [".mp4", ".avi", ".mov", ".mkv"]]
        print("Found videos:", video_files)

        if not video_files:
            print("No video files found in folder.")
            return

        for video_path in video_files:
            print(f"\nProcessing video: {video_path.name}")
            self.extract_frames_from_video(video_path)


if __name__ == "__main__":
    script_dir = Path(__file__).parent.resolve()
    videos_folder = script_dir / "training_videos"
    output_root = script_dir / "dataset/frames/preprocessed"

    # how many frames to extract per video
    num_frames = 10

    extractor = VideoFrameExtractor(videos_folder, output_root, num_frames)
    extractor.process_all_videos()
