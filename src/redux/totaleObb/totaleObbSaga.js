import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import {
  getAllTotaleObbRequest,
  getAllTotaleObbSuccess,
  createTotaleObbRequest,
  createTotaleObbSuccess,
  updateTotaleObbRequest,
  updateTotaleObbSuccess,
  deleteTotaleObbRequest,
  deleteTotaleObbSuccess,
  bulkDeleteTotaleObbRequest,
  bulkDeleteTotaleObbSuccess,
  totaleObbRequestFailure,
} from './totaleObbReducer';

function errorMessage(error, fallback) {
  return error.response?.data?.error || error.response?.data?.message || error.message || fallback;
}

function* getAllTotaleObbSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/totale-obb/all');
    if (response.status === 200) {
      yield put(getAllTotaleObbSuccess(response.data.entries || []));
    } else {
      yield put(totaleObbRequestFailure('Failed to fetch Totale_obb entries'));
    }
  } catch (error) {
    yield put(totaleObbRequestFailure(errorMessage(error, 'Failed to fetch Totale_obb entries')));
  }
}

function* createTotaleObbSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/totale-obb', action.payload);
    if (response.status === 201) {
      yield put(createTotaleObbSuccess(response.data.entry));
    } else {
      yield put(totaleObbRequestFailure('Failed to create Totale_obb entry'));
    }
  } catch (error) {
    yield put(totaleObbRequestFailure(errorMessage(error, 'Failed to create Totale_obb entry')));
  }
}

function* updateTotaleObbSaga(action) {
  try {
    const { entryId, entryData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/totale-obb/${entryId}`, entryData);
    if (response.status === 200) {
      yield put(updateTotaleObbSuccess(response.data.entry));
    } else {
      yield put(totaleObbRequestFailure('Failed to update Totale_obb entry'));
    }
  } catch (error) {
    yield put(totaleObbRequestFailure(errorMessage(error, 'Failed to update Totale_obb entry')));
  }
}

function* deleteTotaleObbSaga(action) {
  try {
    const entryId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/totale-obb/${entryId}`);
    if (response.status === 200) {
      yield put(deleteTotaleObbSuccess(entryId));
    } else {
      yield put(totaleObbRequestFailure('Failed to delete Totale_obb entry'));
    }
  } catch (error) {
    yield put(totaleObbRequestFailure(errorMessage(error, 'Failed to delete Totale_obb entry')));
  }
}

function* bulkDeleteTotaleObbSaga(action) {
  try {
    const ids = action.payload || [];
    const response = yield call([apiClient, apiClient.post], '/totale-obb/bulk-delete', { ids });
    if (response.status === 200) {
      yield put(bulkDeleteTotaleObbSuccess(response.data.deletedIds || ids));
    } else {
      yield put(totaleObbRequestFailure('Failed to delete Totale_obb entries'));
    }
  } catch (error) {
    yield put(totaleObbRequestFailure(errorMessage(error, 'Failed to delete Totale_obb entries')));
  }
}

export default function* totaleObbSaga() {
  yield takeLatest(getAllTotaleObbRequest.type, getAllTotaleObbSaga);
  yield takeLatest(createTotaleObbRequest.type, createTotaleObbSaga);
  yield takeLatest(updateTotaleObbRequest.type, updateTotaleObbSaga);
  yield takeLatest(deleteTotaleObbRequest.type, deleteTotaleObbSaga);
  yield takeLatest(bulkDeleteTotaleObbRequest.type, bulkDeleteTotaleObbSaga);
}
