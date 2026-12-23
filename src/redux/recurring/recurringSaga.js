import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllRecurringRequest,
  getAllRecurringSuccess,
  createRecurringRequest,
  createRecurringSuccess,
  updateRecurringRequest,
  updateRecurringSuccess,
  deleteRecurringRequest,
  deleteRecurringSuccess,
  applyRecurringRequest,
  applyRecurringSuccess,
  recurringRequestFailure,
} from './recurringReducer';
import { getAllTransactionsRequest } from '../transactions/transactionsReducer';

function* getAllRecurringSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/recurring/all');
    if (response.status === 200) {
      yield put(getAllRecurringSuccess(response.data.recurring || []));
    } else {
      yield put(recurringRequestFailure('Failed to fetch recurring rules'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch recurring rules'));
  }
}

function* createRecurringSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/recurring', action.payload);
    if (response.status === 201) {
      yield put(createRecurringSuccess(response.data.recurring));
    } else {
      yield put(recurringRequestFailure('Failed to create recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to create recurring rule'));
  }
}

function* updateRecurringSaga(action) {
  try {
    const { recurringId, recurringData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/recurring/${recurringId}`, recurringData);
    if (response.status === 200) {
      yield put(updateRecurringSuccess(response.data.recurring));
    } else {
      yield put(recurringRequestFailure('Failed to update recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to update recurring rule'));
  }
}

function* deleteRecurringSaga(action) {
  try {
    const recurringId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/recurring/${recurringId}`);
    if (response.status === 200) {
      yield put(deleteRecurringSuccess(recurringId));
    } else {
      yield put(recurringRequestFailure('Failed to delete recurring rule'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to delete recurring rule'));
  }
}

function* applyRecurringSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/recurring/apply', { month: action.payload.month });
    if (response.status === 200) {
      yield put(applyRecurringSuccess(response.data.created || 0));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(recurringRequestFailure('Failed to apply recurring rules'));
    }
  } catch (error) {
    yield put(recurringRequestFailure(error.response?.data?.error || error.message || 'Failed to apply recurring rules'));
  }
}

export default function* recurringSaga() {
  yield takeLatest(getAllRecurringRequest.type, getAllRecurringSaga);
  yield takeLatest(createRecurringRequest.type, createRecurringSaga);
  yield takeLatest(updateRecurringRequest.type, updateRecurringSaga);
  yield takeLatest(deleteRecurringRequest.type, deleteRecurringSaga);
  yield takeLatest(applyRecurringRequest.type, applyRecurringSaga);
}
