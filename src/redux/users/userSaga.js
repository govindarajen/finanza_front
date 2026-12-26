import { call, put, takeLatest } from 'redux-saga/effects';
import { apiClient } from '../../helpers/apiHelper';
import { clearAuthToken } from '../../helpers/authToken';
import { loginRequest, loginSuccess, loginFailure, setLogout, updateUserPreferencesRequest, updateUserPreferencesSuccess, updateUserProfileRequest, updateUserProfileSuccess, updateUserProfileFailure } from './userReducer';
import { getUsersFailure, getUsersSuccess, getUsersRequest } from '../admin/adminReducer';

function* loginSaga(action) {
    try {
        const { username, password, navigate } = action.payload;
        const response = yield call([apiClient, apiClient.post], '/users/login', { username, password });
        if (response.status === 200) {
            yield put(loginSuccess(response.data.user));
            if (navigate) navigate('/dashboard');
        } else {
            yield put(loginFailure('Login failed'));
        }
    } catch (error) {
        yield put(loginFailure(error.message || 'Login failed'));
    }
}

function* updateUserPref(action) {
    try {
        const { pref, navigate } = action.payload;
        const response = yield call([apiClient, apiClient.post], '/users/updateUserPref', { pref });
        if (response.status === 200) {
            yield put(updateUserPreferencesSuccess(response.data.user.pref));
            if (navigate) navigate('/dashboard');
        } else {
            yield put(loginFailure('Login failed'));
        }
    } catch (error) {
        yield put(loginFailure(error.message || 'Login failed'));
    }
}

function* logoutSaga() {
    try {
        yield call([apiClient, apiClient.post], '/users/logout');
    } catch {
        // Even if the request fails, clear local state and leave.
    }
    clearAuthToken();
    localStorage.removeItem('token');
    localStorage.removeItem('persist:root');
    sessionStorage.clear();
    window.location.replace('/login');
}


function* getUsers() {
    try {
        const response = yield call([apiClient, apiClient.get], '/users');
        if (response.status === 200) {
            yield put(getUsersSuccess(response.data.users));
        } else {
            yield put(getUsersFailure('Failed to fetch users'));
        }
    } catch (error) {
        yield put(getUsersFailure(error.message || 'Failed to fetch users'));
    }
}

function* updateProfile(action) {
    try {
        const response = yield call([apiClient, apiClient.put], '/users/updateUser', action.payload);
        if (response.status === 200) {
            yield put(updateUserProfileSuccess(response.data.user));
        } else {
            yield put(updateUserProfileFailure('Login failed'));
        }
    } catch (error) {
        yield put(updateUserProfileFailure(error.message || 'Failed to update user'));
    }
}

export default function* userSaga() {
    yield takeLatest(loginRequest.type, loginSaga);
    yield takeLatest(setLogout.type, logoutSaga);
    yield takeLatest(updateUserPreferencesRequest.type, updateUserPref);
    yield takeLatest(getUsersRequest.type, getUsers);
    yield takeLatest(updateUserProfileRequest.type, updateProfile);
}
