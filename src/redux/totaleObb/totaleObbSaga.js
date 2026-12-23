import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllTotaleObbRequest,
  getAllTotaleObbSuccess,
  totaleObbRequestFailure,
} from './totaleObbReducer';

function* getAllTotaleObbSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/totale-obb/all');
    if (response.status === 200) {
      yield put(getAllTotaleObbSuccess(response.data.entries || []));
    } else {
      yield put(totaleObbRequestFailure('Failed to fetch Totale_obb entries'));
    }
  } catch (error) {
    yield put(totaleObbRequestFailure(error.response?.data?.error || error.message || 'Failed to fetch Totale_obb entries'));
  }
}

export default function* totaleObbSaga() {
  yield takeLatest(getAllTotaleObbRequest.type, getAllTotaleObbSaga);
}
