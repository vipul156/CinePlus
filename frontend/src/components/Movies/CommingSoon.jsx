import MovieCoursel from './MovieCoursel';
import { useAppContext } from '../../context/AppProvider';

const CommingSoon = () => {
  const { upcomingMovies } = useAppContext();
  return (
    <div className='py-7'>
      <MovieCoursel title='Comming Soon' data={upcomingMovies}/>
    </div>
  )
}

export default CommingSoon
