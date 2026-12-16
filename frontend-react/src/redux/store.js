import { createStore } from 'redux';
import { favoritosReducer } from './favoritosReducer';


export const store = createStore(favoritosReducer);
