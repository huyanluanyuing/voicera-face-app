import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface WebcamState {
  isWebcamActive: boolean;
  capturedImage: string | null;
}

const initialState: WebcamState = {
  isWebcamActive: false,
  capturedImage: null,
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
  },
});

export const { setWebcamActive, setCapturedImage } = webcamSlice.actions;
export default webcamSlice.reducer;
