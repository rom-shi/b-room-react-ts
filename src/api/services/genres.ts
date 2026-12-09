import api from '../index';
import { GenreModel } from '../../models/genre';

export const getGenresApi = async (): Promise<GenreModel[]> => {
  const { data } = await api.get<GenreModel[]>('/genres');
  return data;
};
