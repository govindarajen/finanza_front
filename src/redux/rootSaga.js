import { all } from 'redux-saga/effects';

import userSaga from './users/userSaga';
import adminSaga from './admin/adminSaga';
import accountsSaga from './accounts/accountsSaga';
import categoriesSaga from './categories/categoriesSaga';
import transactionsSaga from './transactions/transactionsSaga';
import recurringSaga from './recurring/recurringSaga';
import profileSaga from './profile/profileSaga';
import totaleObbSaga from './totaleObb/totaleObbSaga';
import goalsSaga from './goals/goalsSaga';
import manualChargesSaga from './manualCharges/manualChargesSaga';
import vehiclesSaga from './vehicles/vehiclesSaga';

export default function* rootSaga() {
    yield all([
        userSaga(),
        adminSaga(),
        accountsSaga(),
        categoriesSaga(),
        transactionsSaga(),
        recurringSaga(),
        profileSaga(),
        totaleObbSaga(),
        goalsSaga(),
        manualChargesSaga(),
        vehiclesSaga(),
    ]);
}
