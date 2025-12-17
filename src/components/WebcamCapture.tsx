import React, { useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { setWebcamActive, setCapturedImage } from '../store/webcamSlice';
import { Button, Card, Container, Row, Col } from 'react-bootstrap';

const WebcamCapture: React.FC = () => {
  const webcamRef = useRef<Webcam>(null);
  const dispatch = useDispatch();
  const { isWebcamActive, capturedImage } = useSelector((state: RootState) => state.webcam);

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: "user"
  };

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      dispatch(setCapturedImage(imageSrc));
    }
  }, [webcamRef, dispatch]);

  const handleStart = () => {
    dispatch(setWebcamActive(true));
  };

  const handleStop = () => {
    dispatch(setWebcamActive(false));
    dispatch(setCapturedImage(null));
  };

  return (
    <Container className="mt-4">
      <Row className="justify-content-center">
        <Col md={8}>
          <Card>
            <Card.Header>Webcam Face Recognition</Card.Header>
            <Card.Body className="text-center">
              {isWebcamActive ? (
                <>
                  <div className="mb-3 position-relative">
                    <Webcam
                      audio={false}
                      height={480}
                      ref={webcamRef}
                      screenshotFormat="image/jpeg"
                      width="100%"
                      videoConstraints={videoConstraints}
                    />
                  </div>
                  <div className="d-flex justify-content-center gap-2">
                    <Button variant="danger" onClick={handleStop}>Stop Camera</Button>
                    <Button variant="primary" onClick={capture}>Capture Photo</Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-5">
                  <p>Camera is currently off</p>
                  <Button variant="success" onClick={handleStart}>Start Camera</Button>
                </div>
              )}

              {capturedImage && (
                <div className="mt-4">
                  <h5>Captured Image:</h5>
                  <img src={capturedImage} alt="Captured" className="img-fluid" />
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default WebcamCapture;
