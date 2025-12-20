import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface KnownFace {
  name: string;
  descriptor: number[];
}

interface WebcamState {
  isWebcamActive: boolean;
  capturedImage: string | null;
  knownFaces: KnownFace[];
}

const initialState: WebcamState = {
  isWebcamActive: false,
  capturedImage: null,
  knownFaces: [],
};

const webcamSlice = createSlice({
  name: 'webcam',
  initialState: initialState,
  reducers: {
    setWebcamActive: (state, action: PayloadAction<boolean>) => {
      state.isWebcamActive = action.payload;
    },
    setCapturedImage: (state, action: PayloadAction<string | null>) => {
      state.capturedImage = action.payload;
    },
    registerFace: (state, action: PayloadAction<KnownFace>) => {
      state.knownFaces.push(action.payload);
    },
  },
});


export const { setWebcamActive, setCapturedImage, registerFace } = webcamSlice.actions;
export default webcamSlice.reducer;
