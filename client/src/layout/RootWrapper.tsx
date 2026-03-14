import { silentRefresh } from '@/store/auth/authSlice';
import type { AppDispatch } from '@/store/store';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';


const RootWrapper = () => {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    dispatch(silentRefresh());
  }, [dispatch]);

  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
};

export default RootWrapper;
