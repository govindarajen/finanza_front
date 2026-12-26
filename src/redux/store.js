import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import createSagaMiddleware from 'redux-saga';

import accountSlice from "./users/userReducer.js";
import adminSlice from './admin/adminReducer.js';
import accountsSlice from './accounts/accountsReducer.js';
import categoriesSlice from './categories/categoriesReducer.js';
import transactionsSlice from './transactions/transactionsReducer.js';
import recurringSlice from './recurring/recurringReducer.js';
import profileSlice from './profile/profileReducer.js';
import totaleObbSlice from './totaleObb/totaleObbReducer.js';
import goalsSlice from './goals/goalsReducer.js';
import manualChargesSlice from './manualCharges/manualChargesReducer.js';
import vehiclesSlice from './vehicles/vehiclesReducer.js';

import rootSaga from './rootSaga.js';

const persistConfig = {
    key: 'root',
    storage,
    // Only the session/account state is persisted locally. All finance data
    // is encrypted in MongoDB and re-fetched from the API on page load.
    blacklist: ['admin', 'accounts', 'categories', 'transactions', 'recurring', 'profile', 'totaleObb', 'goals', 'manualCharges', 'vehicles'],
};

const rootReducer = combineReducers({
    account: accountSlice,
    admin: adminSlice,
    accounts: accountsSlice,
    categories: categoriesSlice,
    transactions: transactionsSlice,
    recurring: recurringSlice,
    profile: profileSlice,
    totaleObb: totaleObbSlice,
    goals: goalsSlice,
    manualCharges: manualChargesSlice,
    vehicles: vehiclesSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

const sagaMiddleware = createSagaMiddleware();

const store = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: false,
            thunk: false,
        }).concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

export const persistor = persistStore(store);
export default store;
