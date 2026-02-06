import cv2
import numpy as np
import easyocr

class JerseyNumberReader:
    def __init__(self):
        # Initialize EasyOCR with English (numbers only effectively)
        self.reader = easyocr.Reader(['en'], gpu=True)  # Set gpu=False if no CUDA
        self.confidence_threshold = 0.5
        
    def extract_jersey_region(self, frame, bbox):
        """
        Extracts the upper-back region where jersey numbers appear.
        For back-view elevated camera, this is the top 30-40% of bbox.
        """
        x1, y1, x2, y2 = bbox.astype(int)
        
        # Calculate region of interest (top 35% of bounding box)
        height = y2 - y1
        roi_height = int(height * 0.35)
        
        # Extract jersey region
        jersey_crop = frame[y1:y1+roi_height, x1:x2]
        
        return jersey_crop
    
    def preprocess_for_ocr(self, jersey_crop):
        """
        Enhances contrast and prepares image for OCR.
        """
        if jersey_crop.size == 0:
            return None
            
        # Convert to grayscale
        gray = cv2.cvtColor(jersey_crop, cv2.COLOR_BGR2GRAY)
        
        # Increase contrast using CLAHE
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8,8))
        enhanced = clahe.apply(gray)
        
        # Optional: Apply slight blur to reduce noise
        enhanced = cv2.GaussianBlur(enhanced, (3,3), 0)
        
        return enhanced
    
    def read_number(self, frame, bbox):
        """
        Attempts to read jersey number from a player bounding box.
        Returns (number, confidence) or (None, 0) if unsuccessful.
        """
        # Extract and preprocess jersey region
        jersey_crop = self.extract_jersey_region(frame, bbox)
        processed = self.preprocess_for_ocr(jersey_crop)
        
        if processed is None or processed.size == 0:
            return None, 0
        
        try:
            # Run OCR
            results = self.reader.readtext(processed, allowlist='0123456789')
            
            if not results:
                return None, 0
            
            # Get highest confidence detection
            best_result = max(results, key=lambda x: x[2])
            text, confidence = best_result[1], best_result[2]
            
            # Filter by confidence
            if confidence < self.confidence_threshold:
                return None, 0
            
            # Parse as integer (jersey numbers are typically 1-99)
            try:
                number = int(text)
                if 1 <= number <= 99:
                    return number, confidence
            except ValueError:
                pass
                
        except Exception as e:
            # Silent fail - OCR can be flaky
            pass
        
        return None, 0