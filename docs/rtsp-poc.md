# KRIYOMA – RTSP Streaming POC

**Document type:** Proof of concept  
**Module:** KRIYOMA Vision  
**Environment:** Windows 10/11  
**Streaming protocol:** RTSP over TCP  
**Media server:** MediaMTX  
**Video publisher:** FFmpeg (Docker)  
**Video consumer:** VLC / FFplay / Python OpenCV  

The stream this POC publishes can be scored by the intelligence server. Send `rtsp://kriyoma:kriyoma@localhost:8554/camera` to `POST http://localhost:8100/vision/rtsp`. That call is described in [v5.2.md](v5.2.md).

## 1. Objective

The objective of this POC is to establish and validate an RTSP-based video streaming pipeline for KRIYOMA Vision.

The POC demonstrates how a video source can publish a stream to MediaMTX, which subsequently makes the stream available to multiple consumers through RTSP.

The implementation uses a local video file as a simulated camera source. This allows the streaming infrastructure to be tested without requiring a physical IP camera.

### Expected outcomes

- Configure and run MediaMTX using Docker.
- Publish a local video file as an RTSP stream using FFmpeg.
- Authenticate and manage RTSP publishing and reading.
- Discover active streams through the MediaMTX REST API.
- Play the RTSP stream using VLC or FFplay.
- Consume RTSP frames using Python OpenCV.
- Establish a foundation for integrating YOLO-based object detection.

## 2. Architecture

### High-level architecture

```text
              Windows Development Machine
                         |
                         |
                Local Video File
              samples_data_vtest.avi
                         |
                         |
                  FFmpeg Publisher
                    (Docker)
                         |
                         |
                  RTSP Publishing
                  Port: 8554
                         |
                         |
                  +-------------+
                  |  MediaMTX   |
                  | RTSP Server |
                  +-------------+
                         |
              +----------+----------+
              |          |          |
              |          |          |
             VLC      OpenCV      FFplay
              |          |
              |          |
          Playback   Frame Extraction
                         |
                         |
                    YOLO Inference
                         |
                         |
                 KRIYOMA Vision
```

### Component responsibilities

| Component | Responsibility |
| --- | --- |
| Docker Desktop | Container runtime |
| MediaMTX | RTSP server and stream management |
| FFmpeg | Video encoding and RTSP publishing |
| REST API | Stream discovery and management |
| VLC | RTSP playback testing |
| FFplay | Command-line playback testing |
| Python OpenCV | RTSP consumption and frame extraction |
| YOLO | Object detection. The intelligence server already scores one frame with `detector=yolo` |

## 3. Software prerequisites

Install the following software on the Windows development machine.

| Software | Purpose |
| --- | --- |
| Docker Desktop | Run MediaMTX and FFmpeg containers |
| Git | Source code management (optional) |
| Python 3.11+ | OpenCV integration |
| VLC Media Player | RTSP playback verification |
| FFmpeg | Optional native Windows testing |

On this machine, `python` may be the Windows Store alias. The intelligence service uses `py -3` and `intelligence-server\.venv`.

### 3.1 Verify Docker installation

Open CMD:

```cmd
docker --version
docker compose version
```

Verify Docker is running:

```cmd
docker info
```

### 3.2 Verify Python installation

```cmd
python --version
pip --version
```

### 3.3 Install VLC

Download VLC from https://www.videolan.org/vlc/

VLC is used to validate RTSP playback independently of the KRIYOMA backend.

## 4. Project directory structure

```text
AI/
|
+-- mediamtx/
|   |
|   +-- docker-compose.yml
|   +-- mediamtx.yml (optional)
|
+-- test-media/
|   |
|   +-- samples_data_vtest.avi
|
+-- kriyoma/
    |
    +-- vision/
        |
        +-- rtsp_test.py
```

For this POC, the existing video file is:

```text
C:\Users\Rajnesh.Thakur\AI\test-media\samples_data_vtest.avi
```

## 5. Configure MediaMTX

MediaMTX acts as the central RTSP streaming server.

It receives video streams from publishers and allows authorized consumers to access them.

### 5.1 Docker Compose configuration

Create `C:\Users\Rajnesh.Thakur\AI\mediamtx\docker-compose.yml`:

```yaml
services:
  mediamtx:
    image: bluenviron/mediamtx:1
    container_name: kriyoma-mediamtx
    restart: unless-stopped

    environment:
      MTX_RTSPTRANSPORTS: tcp
      MTX_API: "yes"
      MTX_AUTHMETHOD: internal

      # Authentication
      MTX_AUTHINTERNALUSERS_0_USER: kriyoma
      MTX_AUTHINTERNALUSERS_0_PASS: kriyoma

      # REST API permission
      MTX_AUTHINTERNALUSERS_0_PERMISSIONS_0_ACTION: api

      # RTSP publishing permission
      MTX_AUTHINTERNALUSERS_0_PERMISSIONS_1_ACTION: publish
      MTX_AUTHINTERNALUSERS_0_PERMISSIONS_1_PATH: camera

      # RTSP reading permission
      MTX_AUTHINTERNALUSERS_0_PERMISSIONS_2_ACTION: read
      MTX_AUTHINTERNALUSERS_0_PERMISSIONS_2_PATH: camera

    ports:
      - "8554:8554"
      - "8888:8888"
      - "8889:8889"
      - "9997:9997"
```

| Configuration | Description |
| --- | --- |
| 8554 | RTSP streaming |
| 8888 | HLS |
| 8889 | WebRTC |
| 9997 | REST API |
| api | Allows REST API access |
| publish | Allows publishing streams |
| read | Allows consuming streams |
| camera | Authorized stream path |

The `kriyoma` user has permission to publish and read the `camera` stream.

### 5.2 Start MediaMTX

```cmd
cd C:\Users\Rajnesh.Thakur\AI\mediamtx
docker compose up -d
docker ps
```

Expected container name: `kriyoma-mediamtx`, status `Up`.

### 5.3 Check MediaMTX logs

```cmd
docker logs kriyoma-mediamtx
```

Expected log entries:

```text
MediaMTX started
[RTSP] started with listeners on :8554
[API] started with listener on :9997
```

### 5.4 Verify REST API

```cmd
curl -u kriyoma:kriyoma http://localhost:9997/v3/paths/list
```

Initially, the response should be:

```json
{
  "itemCount": 0,
  "pageCount": 0,
  "items": []
}
```

This is expected because no publisher has connected yet.

## 6. Configure the FFmpeg publisher

FFmpeg reads the local video file, encodes it into H.264, and publishes it to MediaMTX. Docker is used so a native FFmpeg install is not required.

### 6.1 Pull the FFmpeg image

```cmd
docker pull jrottenberg/ffmpeg:6.1-ubuntu
```

### 6.2 Publish the test video

```cmd
docker run -d --name kriyoma-ffmpeg-publisher ^
  -v "C:\Users\Rajnesh.Thakur\AI\test-media:/videos:ro" ^
  jrottenberg/ffmpeg:6.1-ubuntu ^
  -re -stream_loop -1 -i /videos/samples_data_vtest.avi ^
  -c:v libx264 -preset ultrafast -tune zerolatency ^
  -pix_fmt yuv420p -an -f rtsp -rtsp_transport tcp ^
  rtsp://kriyoma:kriyoma@host.docker.internal:8554/camera
```

| Parameter | Description |
| --- | --- |
| `-d` | Run the container in the background |
| `--name` | Assign the container name |
| `-v` | Mount the local video directory |
| `-re` | Read the input at native playback speed |
| `-stream_loop -1` | Loop the video indefinitely |
| `-i` | Input video file |
| `libx264` | H.264 video encoder |
| `ultrafast` | Faster encoding |
| `zerolatency` | Reduce encoding latency |
| `yuv420p` | Compatible pixel format |
| `-an` | Disable audio |
| `-f rtsp` | RTSP output format |
| `-rtsp_transport tcp` | Use TCP transport |

The publisher sends the stream to `rtsp://host.docker.internal:8554/camera`. `host.docker.internal` lets the FFmpeg container reach MediaMTX on the Windows host. Keep the publisher container running while testing.

## 7. Verify the RTSP publisher

### 7.1 Check publisher status

```cmd
docker ps -a --filter "name=kriyoma-ffmpeg-publisher"
```

Expected: `kriyoma-ffmpeg-publisher` is `Up`.

### 7.2 Check publisher logs

```cmd
docker logs kriyoma-ffmpeg-publisher
```

FFmpeg should initialize the RTSP output. The log should not contain `401 Unauthorized`, `Connection refused`, or `Conversion failed`.

### 7.3 Verify MediaMTX logs

```cmd
docker logs kriyoma-mediamtx --tail 50
```

Look for an incoming RTSP publisher connection.

## 8. Discover active streams

```cmd
curl -u kriyoma:kriyoma http://localhost:9997/v3/paths/list
```

Expected response:

```json
{
  "itemCount": 1,
  "pageCount": 1,
  "items": [
    {
      "name": "camera",
      "ready": true,
      "source": {
        "type": "publisher"
      }
    }
  ]
}
```

The response can contain additional fields depending on the MediaMTX version.

| Field | Description |
| --- | --- |
| `itemCount` | Number of returned paths |
| `name` | Registered stream path |
| `ready` | Whether the stream is available |
| `source.type` | Source of the stream |

Expected result: path `camera`, ready `true`, source `publisher`.

## 9. RTSP URL

```text
rtsp://username:password@hostname:port/path
```

For this POC the consumer URL is:

```text
rtsp://kriyoma:kriyoma@localhost:8554/camera
```

Where to use each address:

| Component | URL |
| --- | --- |
| FFmpeg publisher (Docker) | `rtsp://kriyoma:kriyoma@host.docker.internal:8554/camera` |
| KRIYOMA OpenCV (Windows) | `rtsp://kriyoma:kriyoma@localhost:8554/camera` |
| VLC (Windows) | `rtsp://kriyoma:kriyoma@localhost:8554/camera` |

FFmpeg runs inside Docker, so it reaches MediaMTX through `host.docker.internal`. OpenCV and VLC run on Windows, so they use `localhost`.

| Purpose | URL |
| --- | --- |
| RTSP publisher destination | `rtsp://kriyoma:kriyoma@host.docker.internal:8554/camera` |
| RTSP consumer | `rtsp://kriyoma:kriyoma@localhost:8554/camera` |
| REST API | `http://localhost:9997/v3/paths/list` |
| HLS playback | `http://localhost:8888/camera/index.m3u8` |
| WebRTC playback | `http://localhost:8889/camera` |
| KRIYOMA vision | `POST http://localhost:8100/vision/rtsp` with the consumer URL and `"detector": "yolo"` |

HLS and WebRTC playback should also be tested with the appropriate authentication configuration.

## 10. Test playback in VLC

1. Open VLC Media Player.
2. Choose Media, then Open Network Stream.
3. Enter `rtsp://kriyoma:kriyoma@localhost:8554/camera`.
4. Click Play.

The video from `samples_data_vtest.avi` should play continuously. That confirms MediaMTX is receiving and serving the stream.

## 11. Test playback with FFplay

If native FFmpeg is installed on Windows:

```cmd
ffplay -rtsp_transport tcp rtsp://kriyoma:kriyoma@localhost:8554/camera
```

The video should open in an FFplay window. This test is optional when VLC playback already succeeds.

## 12. Read frames with Python OpenCV

After the stream plays in VLC, consume it from Python.

### 12.1 Install OpenCV

```cmd
pip install opencv-python
python -c "import cv2; print(cv2.__version__)"
```

The intelligence service already has OpenCV in `intelligence-server\.venv`. That build is headless, so `cv2.imshow` is for this standalone playback script, not for the API process.

### 12.2 Create the test script

Create `C:\Users\Rajnesh.Thakur\AI\kriyoma\vision\rtsp_test.py`:

```python
import cv2

RTSP_URL = "rtsp://kriyoma:kriyoma@localhost:8554/camera"


def main():
    cap = cv2.VideoCapture(RTSP_URL, cv2.CAP_FFMPEG)

    if not cap.isOpened():
        print("Unable to connect to RTSP stream")
        return

    print("Connected to KRIYOMA RTSP stream")

    while True:
        ret, frame = cap.read()

        if not ret:
            print("Unable to read frame")
            break

        cv2.imshow("KRIYOMA Vision - Camera 01", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
```

### 12.3 Run it

```cmd
cd C:\Users\Rajnesh.Thakur\AI\kriyoma\vision
python rtsp_test.py
```

OpenCV connects to MediaMTX, frames keep arriving, and a window shows the video. Press `q` to close the window.

To score one of those frames inside KRIYOMA, with the intelligence server already running:

```cmd
curl -H "Content-Type: application/json" -d "{\"deviceId\":\"eed1796b-2510-4b07-86f2-2a7daf348c49\",\"url\":\"rtsp://kriyoma:kriyoma@localhost:8554/camera\",\"detector\":\"yolo\",\"samples\":1}" http://localhost:8100/vision/rtsp
```

## 13. Troubleshooting

### 401 Unauthorized

Publishing or reading permission is missing. The compose file needs `api`, `publish` on path `camera`, and `read` on path `camera` for user `kriyoma`. Then:

```cmd
docker compose down
docker compose up -d
```

### No registered paths

The path list returns `itemCount` 0. Check:

```cmd
docker ps -a
docker logs kriyoma-ffmpeg-publisher
docker logs kriyoma-mediamtx --tail 50
```

The publisher must be running and connected.

### Connection refused

```cmd
docker ps
netstat -ano | findstr :8554
```

Check the Docker port mapping and the Windows firewall.

### OpenCV cannot read frames

Check the RTSP URL and credentials, that the MediaMTX path is ready, that the FFmpeg publisher is running, that OpenCV was built with FFmpeg, and that RTSP over TCP can connect.

### Publisher container has exited

```cmd
docker ps -a --filter "name=kriyoma-ffmpeg-publisher"
docker logs kriyoma-ffmpeg-publisher
```

Remove the container and start it again after the underlying error is fixed.

## 14. Docker management

```cmd
docker ps
docker ps -a
docker logs kriyoma-mediamtx --tail 100
docker logs kriyoma-ffmpeg-publisher --tail 100
docker stop kriyoma-ffmpeg-publisher
docker start kriyoma-ffmpeg-publisher
docker compose down
docker compose up -d
docker rm -f kriyoma-ffmpeg-publisher
```

Run `docker compose` from `C:\Users\Rajnesh.Thakur\AI\mediamtx`.

## 15. Validation checklist

| Check | Expected result |
| --- | --- |
| Docker Desktop | Running |
| MediaMTX container | Running |
| RTSP listener | Port 8554 active |
| REST API | Accessible on port 9997 |
| FFmpeg publisher | Running |
| RTSP authentication | Successful |
| MediaMTX path discovery | `camera` registered |
| Stream readiness | `ready: true` |
| VLC playback | Successful |
| OpenCV connection | Successful |
| Frame extraction | Continuous frames |
| KRIYOMA vision | `POST /vision/rtsp` returns detections or an empty list |

## 16. Later camera setup

The same MediaMTX server can sit in front of physical IP cameras.

```text
       IP Camera 01       IP Camera 02
            |                  |
            +--------+---------+
                     |
                  MediaMTX
                     |
              KRIYOMA Vision
              POST /vision/rtsp
                     |
              Person detection
                     |
                 Core event
                     |
              KRIYOMA frontend
```

Later work can add more cameras, dynamic registration, health checks, reconnect, a chosen frame rate, a live dashboard, WebRTC playback in the browser, and cameras that are not on the same machine. YOLO scoring of a single grabbed frame is already available through `detector=yolo`.

## 17. Conclusion

This POC is the video ingestion path for KRIYOMA Vision. MediaMTX holds the RTSP stream, FFmpeg publishes a local file as a stand-in camera, VLC checks playback, and OpenCV reads frames. The intelligence server scores those frames without storing the video.

Verified consumer URL:

```text
rtsp://kriyoma:kriyoma@localhost:8554/camera
```
