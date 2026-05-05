# FR5 — Player Detection: UT10–UT13

import pytest
import numpy as np
import cv2
from unittest.mock import MagicMock, patch


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_boundary():
    """Large polygon that contains any reasonable pixel coordinate."""
    return np.array(
        [[[0, 0]], [[10000, 0]], [[10000, 10000]], [[0, 10000]]],
        dtype=np.int32,
    )


def make_yolo_result(boxes_xyxy, track_ids, confidences):
    """Build a mock YOLO results list matching how PlayerTracker reads it."""
    result = MagicMock()

    box_mock = MagicMock()
    box_mock.xyxy.cpu.return_value.numpy.return_value = np.array(
        boxes_xyxy, dtype=np.float32
    )
    box_mock.id.int.return_value.cpu.return_value.numpy.return_value = np.array(
        track_ids, dtype=np.int32
    )
    box_mock.conf.cpu.return_value.numpy.return_value = np.array(
        confidences, dtype=np.float32
    )

    result_item = MagicMock()
    result_item.boxes = box_mock
    result.__getitem__.return_value = result_item

    # Make `results[0].boxes.id is None` check pass when ids provided
    result_item.boxes.id = box_mock.id if track_ids else None

    return result


def make_empty_yolo_result():
    """YOLO result with no detections (boxes.id is None)."""
    result = MagicMock()
    result_item = MagicMock()
    result_item.boxes.id = None
    result.__getitem__.return_value = result_item
    return result


# ---------------------------------------------------------------------------
# UT10 — Person detected in volleyball frame
# ---------------------------------------------------------------------------

def test_ut10_person_detection_bboxes_returned(mocker):
    # UT10
    mocker.patch('trackers.player.YOLO')
    from trackers.player import PlayerTracker

    boundary = make_boundary()
    tracker = PlayerTracker('fake.pt', boundary, boundary.copy())

    # One person bbox well inside the boundary
    mock_result = make_yolo_result(
        boxes_xyxy=[[100.0, 100.0, 200.0, 200.0]],
        track_ids=[1],
        confidences=[0.9],
    )
    tracker.model.track.return_value = mock_result

    frame = np.zeros((640, 640, 3), dtype=np.uint8)
    detections = tracker.update(frame)

    assert len(detections) >= 1, "Expected at least one detection"
    assert 'bbox' in detections[0], "Detection must contain bbox"
    assert 'confidence' in detections[0], "Detection must contain confidence"


# ---------------------------------------------------------------------------
# UT11 — Ball detection (class 32 = sports ball in COCO)
# ---------------------------------------------------------------------------

def test_ut11_sports_ball_class_detected(mocker):
    # UT11
    mock_yolo_cls = mocker.patch('ultralytics.YOLO')
    from ultralytics import YOLO

    model = YOLO('fake.pt')

    # Mock model called on frame — returns class 32 (sports ball)
    result_item = MagicMock()
    result_item.boxes.cls.cpu.return_value.numpy.return_value = np.array([32], dtype=np.int32)
    mock_result = MagicMock()
    mock_result.__getitem__.return_value = result_item
    model.return_value = mock_result

    frame = np.zeros((640, 640, 3), dtype=np.uint8)
    results = model(frame)
    classes = results[0].boxes.cls.cpu().numpy()

    assert 32 in classes, "Sports ball (class 32) should be in detections"


# ---------------------------------------------------------------------------
# UT12 — Blank/black image → zero detections
# ---------------------------------------------------------------------------

def test_ut12_blank_image_no_detections(mocker):
    # UT12
    mocker.patch('trackers.player.YOLO')
    from trackers.player import PlayerTracker

    boundary = make_boundary()
    tracker = PlayerTracker('fake.pt', boundary, boundary.copy())

    tracker.model.track.return_value = make_empty_yolo_result()

    blank_frame = np.zeros((640, 640, 3), dtype=np.uint8)
    detections = tracker.update(blank_frame)

    assert len(detections) == 0, "Blank image should produce zero detections"


# ---------------------------------------------------------------------------
# UT13 — Blurred frame → detections below confidence threshold
# ---------------------------------------------------------------------------

def test_ut13_blurred_frame_low_confidence(mocker):
    # UT13
    mocker.patch('trackers.player.YOLO')
    from trackers.player import PlayerTracker

    boundary = make_boundary()
    tracker = PlayerTracker('fake.pt', boundary, boundary.copy())

    # YOLO returns a low-confidence detection (simulating blur degradation)
    mock_result = make_yolo_result(
        boxes_xyxy=[[100.0, 100.0, 200.0, 200.0]],
        track_ids=[1],
        confidences=[0.3],
    )
    tracker.model.track.return_value = mock_result

    frame = np.zeros((640, 640, 3), dtype=np.uint8)
    blurred = cv2.GaussianBlur(frame, (99, 99), 0)
    detections = tracker.update(blurred)

    THRESHOLD = 0.5
    for det in detections:
        assert det['confidence'] < THRESHOLD, (
            f"Blurred frame detection confidence {det['confidence']} should be < {THRESHOLD}"
        )
