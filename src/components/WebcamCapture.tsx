import React, { useRef, useCallback, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { setWebcamActive, setCapturedImage, registerFace } from '../store/webcamSlice';
import { Button, Card, Container, Row, Col, Form} from 'react-bootstrap';

const WebcamCapture: React.FC = () => {
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const webcamCanvasRef = useRef<HTMLCanvasElement>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [newFaceName, setNewFaceName] = useState('');
  const [currentDescriptor, setCurrentDescriptor] = useState<Float32Array | null>(null);
  const dispatch = useDispatch();
  const { isWebcamActive, capturedImage, knownFaces } = useSelector((state: RootState) => state.webcam);
  
  // Use a ref to keep track of knownFaces in the interval closure
  const knownFacesRef = useRef(knownFaces);

  useEffect(() => {
    knownFacesRef.current = knownFaces;
  }, [knownFaces]);

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = '/models';
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
          faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
        console.log('Models loaded');
      } catch (error) {
        console.error('Error loading models:', error);
      }
    };
    loadModels();
  }, []);

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: "user"
  };

  const getFaceMatcher = () => {
    if (knownFacesRef.current.length === 0) return null;
    const labeledDescriptors = knownFacesRef.current.map(face => {
      return new faceapi.LabeledFaceDescriptors(face.name, [new Float32Array(face.descriptor)]);
    });
    return new faceapi.FaceMatcher(labeledDescriptors, 0.6);
  };

  const handleVideoOnPlay = () => {
    const interval = setInterval(async () => {
      if (webcamRef.current && webcamRef.current.video && webcamCanvasRef.current) {
        const video = webcamRef.current.video;
        if (video.readyState === 4) {
          const displaySize = { width: video.clientWidth, height: video.clientHeight };
          faceapi.matchDimensions(webcamCanvasRef.current, displaySize);
          
          const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceExpressions()
            .withAgeAndGender()
            .withFaceDescriptors();
            
          const resizedDetections = faceapi.resizeResults(detections, displaySize);
          const faceMatcher = getFaceMatcher();

          // Update current descriptor for registration if exactly one face is found
          if (detections.length === 1) {
            setCurrentDescriptor(detections[0].descriptor);
          } else {
            setCurrentDescriptor(null);
          }
          
          const canvas = webcamCanvasRef.current;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            faceapi.draw.drawDetections(canvas, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
            faceapi.draw.drawFaceExpressions(canvas, resizedDetections);
            
            resizedDetections.forEach(detection => {
              const box = detection.detection.box;
              let label = `${Math.round(detection.age)} year old ${detection.gender}`;
              
              if (faceMatcher) {
                const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
                if (bestMatch.label !== 'unknown') {
                  label = `${bestMatch.label} (${label})`;
                }
              }

              const drawBox = new faceapi.draw.DrawBox(box, { label });
              drawBox.draw(canvas);
            });
          }
        }
      }
    }, 100);
    return () => clearInterval(interval);
  };

  // Effect to handle video play loop
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    if (isWebcamActive && modelsLoaded) {
       // We need to wait for video to be ready, but the interval in handleVideoOnPlay checks readyState
       cleanup = handleVideoOnPlay();
    }
    return () => {
      if (cleanup) cleanup();
    };
  }, [isWebcamActive, modelsLoaded]);

  const handleImageLoad = async () => {
    if (imgRef.current && imageCanvasRef.current && modelsLoaded) {
      const img = imgRef.current;
      const displaySize = { width: img.clientWidth, height: img.clientHeight };
      faceapi.matchDimensions(imageCanvasRef.current, displaySize);

      const detections = await faceapi.detectAllFaces(img, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceExpressions()
        .withAgeAndGender()
        .withFaceDescriptors();

      const resizedDetections = faceapi.resizeResults(detections, displaySize);
      const faceMatcher = getFaceMatcher();
      
      const canvas = imageCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        faceapi.draw.drawDetections(canvas, resizedDetections);
        faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
        faceapi.draw.drawFaceExpressions(canvas, resizedDetections);
        
        resizedDetections.forEach(detection => {
          const box = detection.detection.box;
          let label = `${Math.round(detection.age)} year old ${detection.gender}`;

          if (faceMatcher) {
            const bestMatch = faceMatcher.findBestMatch(detection.descriptor);
            if (bestMatch.label !== 'unknown') {
              label = `${bestMatch.label} (${label})`;
            }
          }

          const drawBox = new faceapi.draw.DrawBox(box, { label });
          drawBox.draw(canvas);
        });
      }
    }
  };

  // Re-run image detection when capturedImage changes
  useEffect(() => {
    if (capturedImage && modelsLoaded) {
        // Give time for image to render
        setTimeout(handleImageLoad, 500);
    }
  }, [capturedImage, modelsLoaded]);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      dispatch(setCapturedImage(imageSrc));
    }
  }, [webcamRef, dispatch]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          dispatch(setCapturedImage(reader.result));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStart = () => {
    dispatch(setWebcamActive(true));
  };

  const handleStop = () => {
    dispatch(setWebcamActive(false));
    dispatch(setCapturedImage(null));
  };

  const handleRegisterFace = () => {
    if (currentDescriptor && newFaceName.trim()) {
      const faceMatcher = getFaceMatcher();
      if (faceMatcher) {
        const bestMatch = faceMatcher.findBestMatch(currentDescriptor);
        if (bestMatch.label !== 'unknown') {
          alert(`This face is already registered as ${bestMatch.label}.`);
          return;
        }
      }

      dispatch(registerFace({
        name: newFaceName.trim(),
        descriptor: Array.from(currentDescriptor)
      }));
      setNewFaceName('');
      alert(`Registered face for ${newFaceName}`);
    }
  };

  return (
    <Container className="mt-4">
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <Row className="justify-content-center">
        <Col md={8}>
          <Card>
            <Card.Header>Webcam Face Recognition</Card.Header>
            <Card.Body className="text-center">
              {isWebcamActive ? (
                <>
                  <div className="mb-3 position-relative" style={{ display: 'inline-block' }}>
                    <Webcam
                      audio={false}
                      height={480}
                      ref={webcamRef}
                      screenshotFormat="image/jpeg"
                      width="100%"
                      videoConstraints={videoConstraints}
                    />
                    <canvas ref={webcamCanvasRef} style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }} />
                  </div>
                  <div className="d-flex justify-content-center gap-2 mb-3">
                    <Button variant="danger" onClick={handleStop}>Stop Camera</Button>
                    <Button variant="primary" onClick={capture}>Capture Photo</Button>
                    <Button variant="info" onClick={handleUploadClick}>Upload Photo</Button>
                  </div>
                  
                  {currentDescriptor && (
                    <div className="d-flex justify-content-center align-items-center gap-2">
                      <Form.Control 
                        type="text" 
                        placeholder="Enter Name" 
                        value={newFaceName}
                        onChange={(e) => setNewFaceName(e.target.value)}
                        style={{ maxWidth: '200px' }}
                      />
                      <Button variant="success" onClick={handleRegisterFace} disabled={!newFaceName.trim()}>
                        Register Face
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-5">
                  <p>Camera is currently off</p>
                  <div className="d-flex justify-content-center gap-2">
                    <Button variant="success" onClick={handleStart}>Start Camera</Button>
                    <Button variant="info" onClick={handleUploadClick}>Upload Photo</Button>
                  </div>
                </div>
              )}

              {capturedImage && (
                <div className="mt-4 position-relative" style={{ display: 'inline-block' }}>
                  <h5>Captured Image:</h5>
                  <img ref={imgRef} src={capturedImage} alt="Captured" className="img-fluid" onLoad={handleImageLoad} />
                  <canvas ref={imageCanvasRef} style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }} />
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
