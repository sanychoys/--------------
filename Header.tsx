import './Header.css'

export default function Header() {
  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">AUDIOMOD</div>
        <nav className="navigation">
          <a>PRODUCTS</a>
          <a>TECHNOLOGY</a>
          <a className="optional experience">EXPERIENCE</a>
          <a className="optional about">ABOUT</a>
        </nav>
      </div>
      <button className="header-button">BUTTON</button>
      <button className="menu-button">☰</button>
    </header>
  )
}
