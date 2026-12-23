import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import { getAllTransactionsRequest } from '../transactions/transactionsReducer';
import {
  getAllVehiclesRequest,
  getAllVehiclesSuccess,
  createVehicleRequest,
  createVehicleSuccess,
  updateVehicleRequest,
  updateVehicleSuccess,
  deleteVehicleRequest,
  deleteVehicleSuccess,
  createRefuelRequest,
  createRefuelSuccess,
  updateRefuelRequest,
  updateRefuelSuccess,
  deleteRefuelRequest,
  deleteRefuelSuccess,
  vehiclesRequestFailure,
} from './vehiclesReducer';

const errorMessage = (error, fallback) => error?.response?.data?.error || error?.message || fallback;

function* getAllVehiclesSaga() {
  try {
    const response = yield call([apiClient, apiClient.get], '/vehicles/all');
    if (response.status === 200) {
      yield put(getAllVehiclesSuccess({
        vehicles: response.data.vehicles || [],
        refuels: response.data.refuels || [],
      }));
    } else {
      yield put(vehiclesRequestFailure('Failed to fetch vehicles'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to fetch vehicles')));
  }
}

function* createVehicleSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/vehicles', action.payload);
    if (response.status === 201) {
      yield put(createVehicleSuccess(response.data.vehicle));
    } else {
      yield put(vehiclesRequestFailure('Failed to create vehicle'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to create vehicle')));
  }
}

function* updateVehicleSaga(action) {
  try {
    const { vehicleId, vehicleData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/vehicles/${vehicleId}`, vehicleData);
    if (response.status === 200) {
      yield put(updateVehicleSuccess(response.data.vehicle));
    } else {
      yield put(vehiclesRequestFailure('Failed to update vehicle'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to update vehicle')));
  }
}

function* deleteVehicleSaga(action) {
  try {
    const vehicleId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/vehicles/${vehicleId}`);
    if (response.status === 200) {
      yield put(deleteVehicleSuccess(vehicleId));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(vehiclesRequestFailure('Failed to delete vehicle'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to delete vehicle')));
  }
}

function* createRefuelSaga(action) {
  try {
    const response = yield call([apiClient, apiClient.post], '/vehicles/refuels', action.payload);
    if (response.status === 201) {
      yield put(createRefuelSuccess(response.data.refuel));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(vehiclesRequestFailure('Failed to create refuel'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to create refuel')));
  }
}

function* updateRefuelSaga(action) {
  try {
    const { refuelId, refuelData } = action.payload;
    const response = yield call([apiClient, apiClient.put], `/vehicles/refuels/${refuelId}`, refuelData);
    if (response.status === 200) {
      yield put(updateRefuelSuccess(response.data.refuel));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(vehiclesRequestFailure('Failed to update refuel'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to update refuel')));
  }
}

function* deleteRefuelSaga(action) {
  try {
    const refuelId = action.payload;
    const response = yield call([apiClient, apiClient.delete], `/vehicles/refuels/${refuelId}`);
    if (response.status === 200) {
      yield put(deleteRefuelSuccess(refuelId));
      yield put(getAllTransactionsRequest());
    } else {
      yield put(vehiclesRequestFailure('Failed to delete refuel'));
    }
  } catch (error) {
    yield put(vehiclesRequestFailure(errorMessage(error, 'Failed to delete refuel')));
  }
}

export default function* vehiclesSaga() {
  yield takeLatest(getAllVehiclesRequest.type, getAllVehiclesSaga);
  yield takeLatest(createVehicleRequest.type, createVehicleSaga);
  yield takeLatest(updateVehicleRequest.type, updateVehicleSaga);
  yield takeLatest(deleteVehicleRequest.type, deleteVehicleSaga);
  yield takeLatest(createRefuelRequest.type, createRefuelSaga);
  yield takeLatest(updateRefuelRequest.type, updateRefuelSaga);
  yield takeLatest(deleteRefuelRequest.type, deleteRefuelSaga);
}
