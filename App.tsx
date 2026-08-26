import Header from './components/Header/Header'
import Hero from './components/Hero/Hero'

export default function App() {
  return (
    <main className="app">
      <Header />
      <div className="black-shell">
        <Hero />
      </div>
    </main>
  )
}
