import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllCategoriesRequest,
  getAllCategoriesSuccess,
  createCategoryRequest,
  createCategorySuccess,
  updateCategoryRequest,
  updateCategorySuccess,
  deleteCategoryRequest,
  deleteCategorySuccess,
  categoriesRequestFailure,
} from './categoriesReducer';
import { getAllTransactionsRequest } from '../transactions/transactionsReducer';
import { getAllRecurringRequest } from '../recurring/recurringReducer';

function* getAllCategoriesSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/categories/all');
    if (response.status === 200) {
      yield put(getAllCategoriesSuccess(response.data.categories || []));
    } else {
      yield put(categoriesRequestFailure('Failed to fetch categories'));
    }
  } catch (error) {
    yield put(categoriesRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch categories'));
  }
}

function* createCategorySaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/categories', action.payload);
    if (response.status === 201) {
      yield put(createCategorySuccess(response.data.category));
    } else {
      yield put(categoriesRequestFailure('Failed to create category'));
    }
  } catch (error) {
    yield put(categoriesRequestFailure(error.response?.data?.error || error.message || 'Failed to create category'));
  }
}

function* updateCategorySaga(action) {
  try {
    const { categoryId, categoryData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/categories/${categoryId}`, categoryData);
    if (response.status === 200) {
      yield put(updateCategorySuccess(response.data.category));
    } else {
      yield put(categoriesRequestFailure('Failed to update category'));
    }
  } catch (error) {
    yield put(categoriesRequestFailure(error.response?.data?.error || error.message || 'Failed to update category'));
  }
}

function* deleteCategorySaga(action) {
  try {
    const categoryId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/categories/${categoryId}`);
    if (response.status === 200) {
      yield put(deleteCategorySuccess(categoryId));
      yield put(getAllTransactionsRequest());
      yield put(getAllRecurringRequest());
    } else {
      yield put(categoriesRequestFailure('Failed to delete category'));
    }
  } catch (error) {
    yield put(categoriesRequestFailure(error.response?.data?.error || error.message || 'Failed to delete category'));
  }
}

export default function* categoriesSaga() {
  yield takeLatest(getAllCategoriesRequest.type, getAllCategoriesSaga);
  yield takeLatest(createCategoryRequest.type, createCategorySaga);
  yield takeLatest(updateCategoryRequest.type, updateCategorySaga);
  yield takeLatest(deleteCategoryRequest.type, deleteCategorySaga);
}
