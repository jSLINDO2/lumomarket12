import Header from '../components/layout/Header.jsx'
import Footer from '../components/layout/Footer.jsx'

export default function MainLayout({ children }) {
  return (
    <>
      <Header />
      <main className="main-content">{children}</main>
      <Footer />
    </>
  )
}
