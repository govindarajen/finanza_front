import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  value: {
    categories: [],
  },
  loading: false,
  error: null,
};

export const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {
    getAllCategoriesRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getAllCategoriesSuccess: (state, action) => {
      state.value.categories = action.payload;
      state.loading = false;
      state.error = null;
    },
    createCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    createCategorySuccess: (state, action) => {
      state.value.categories.push(action.payload);
      state.loading = false;
      state.error = null;
    },
    updateCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    updateCategorySuccess: (state, action) => {
      const index = state.value.categories.findIndex((category) => category._id === action.payload._id);
      if (index !== -1) state.value.categories[index] = action.payload;
      state.loading = false;
      state.error = null;
    },
    deleteCategoryRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    deleteCategorySuccess: (state, action) => {
      state.value.categories = state.value.categories.filter((category) => category._id !== action.payload);
      state.loading = false;
      state.error = null;
    },
    categoriesRequestFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  getAllCategoriesRequest,
  getAllCategoriesSuccess,
  createCategoryRequest,
  createCategorySuccess,
  updateCategoryRequest,
  updateCategorySuccess,
  deleteCategoryRequest,
  deleteCategorySuccess,
  categoriesRequestFailure,
} = categoriesSlice.actions;

export default categoriesSlice.reducer;
