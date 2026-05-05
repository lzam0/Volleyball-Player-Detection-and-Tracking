# FR7 — Court Mapping: UT14–UT16

import pytest
import numpy as np
from numbers import Real


def make_boundary():
    return np.array(
        [[[0, 0]], [[10000, 0]], [[10000, 10000]], [[0, 10000]]],
        dtype=np.int32,
    )


@pytest.fixture
def tracker_with_H(mocker):
    mocker.patch('trackers.player.YOLO')
    from trackers.player import PlayerTracker

    boundary = make_boundary()
    H = np.eye(3, dtype=np.float32)  # Identity: court coords ≈ pixel coords
    return PlayerTracker('fake.pt', boundary, boundary.copy(), homography_matrix=H)


@pytest.fixture
def tracker_no_H(mocker):
    mocker.patch('trackers.player.YOLO')
    from trackers.player import PlayerTracker

    boundary = make_boundary()
    return PlayerTracker('fake.pt', boundary, boundary.copy())  # H defaults to None


# ---------------------------------------------------------------------------
# UT14 — Valid pixel coords + homography → valid 2D court coordinate
# ---------------------------------------------------------------------------

def test_ut14_valid_coordinates_mapped(tracker_with_H):
    # UT14
    cx, cy = tracker_with_H._map_to_court(300.0, 400.0)

    assert cx is not None, "Court x should not be None for valid input"
    assert cy is not None, "Court y should not be None for valid input"
    assert isinstance(cx, Real), "Court x should be a numeric type"
    assert isinstance(cy, Real), "Court y should be a numeric type"


# ---------------------------------------------------------------------------
# UT15 — H is None → graceful handling, no unhandled exception
# ---------------------------------------------------------------------------

def test_ut15_null_homography_handled_gracefully(tracker_no_H):
    # UT15
    try:
        cx, cy = tracker_no_H._map_to_court(300.0, 400.0)
    except Exception as e:
        pytest.fail(f"_map_to_court raised an exception with H=None: {e}")

    assert cx is None, "cx should be None when H is not set"
    assert cy is None, "cy should be None when H is not set"


# ---------------------------------------------------------------------------
# UT16 — Multiple coordinates → all mapped, output count matches input count
# ---------------------------------------------------------------------------

def test_ut16_multiple_coordinates_all_mapped(tracker_with_H):
    # UT16
    test_points = [
        (100.0, 200.0),
        (300.0, 400.0),
        (500.0, 600.0),
        (700.0, 800.0),
        (900.0, 100.0),
    ]

    results = [tracker_with_H._map_to_court(x, y) for x, y in test_points]

    assert len(results) == len(test_points), "Output count must match input count"
    for i, (cx, cy) in enumerate(results):
        assert cx is not None and cy is not None, (
            f"Point {i} ({test_points[i]}) was not mapped — got ({cx}, {cy})"
        )
