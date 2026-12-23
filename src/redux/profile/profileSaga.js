import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getProfileRequest,
  getProfileSuccess,
  updateProfileRequest,
  updateProfileSuccess,
  profileRequestFailure,
} from './profileReducer';

function* getProfileSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/profile');
    if (response.status === 200) {
      yield put(getProfileSuccess(response.data.profile));
    } else {
      yield put(profileRequestFailure('Failed to fetch profile'));
    }
  } catch (error) {
    yield put(profileRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch profile'));
  }
}

function* updateProfileSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.put], '/profile', action.payload);
    if (response.status === 200) {
      yield put(updateProfileSuccess(response.data.profile));
    } else {
      yield put(profileRequestFailure('Failed to update profile'));
    }
  } catch (error) {
    yield put(profileRequestFailure(error.response?.data?.error || error.message || 'Failed to update profile'));
  }
}

export default function* profileSaga() {
  yield takeLatest(getProfileRequest.type, getProfileSaga);
  yield takeLatest(updateProfileRequest.type, updateProfileSaga);
}
