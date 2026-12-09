import { AxiosResponse } from 'axios';
import { BookModel } from '../../models/book';
import { UserModel } from '../../models/user';
import axios from '../index';

export type UserResponse = {
  accessToken?: string
  user: UserModel
};

type AuthCredentials = {
  email: string
  password: string
  replay?: string
};

type EditData = {
  email?: string
  name?: string
  newPassword?: string
  password?: string
};

type PhotoData = {
  file: string
};

export const getUser = (): Promise<AxiosResponse<UserModel>> => {
  return axios.get('/user');
};

export const registerUser = (data: AuthCredentials): Promise<AxiosResponse<UserResponse>> => {
  return axios.post('/auth/register', data);
};

export const loginUser = (data: AuthCredentials): Promise<AxiosResponse<UserResponse>> => {
  return axios.post('/auth/login', data);
};

export const logoutUserApi = (): Promise<AxiosResponse<{ message: string }>> => {
  return axios.post('/auth/logout');
};

export const photoUser = (data: PhotoData): Promise<AxiosResponse<UserResponse>> => {
  return axios.put('/user/uploadphoto', data);
};

export const deletePhotoUser = (): Promise<AxiosResponse<UserResponse>> => {
  return axios.delete('/user/photo');
};

export const updateUser = (data: EditData): Promise<AxiosResponse<UserResponse>> => {
  return axios.put('/user/edit', data);
};

export const deleteUserAccount = (): Promise<AxiosResponse<{ message: string }>> => {
  return axios.delete('/user');
};

export const toggleFavoriteBookApi = (bookId: string): Promise<AxiosResponse<UserResponse>> => {
  return axios.post('/user/favorites', { bookId });
};

export const getFavoriteBooksApi = async (): Promise<BookModel[]> => {
  const { data } = await axios.get<BookModel[]>('/user/favorites');
  return data;
};

export const promoteToAdminApi = (): Promise<AxiosResponse<UserResponse>> => {
  return axios.post('/user/promote-admin');
};
