import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import NetworkErrorChip from '../NetworkErrorChip/NetworkErrorChip';

const Layout: React.FC = () => {
  return (
    <>
      <NetworkErrorChip />
      <Header />
      <Outlet />
      <Footer />
    </>
  );
};

export default Layout;
