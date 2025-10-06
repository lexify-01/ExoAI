import SpaceBackground from './components/SpaceBackground';
import ChatInterface from './components/ChatInterface';

function App() {
  return (
    <div className="min-h-screen relative">
      <SpaceBackground />
      <div className="relative z-10">
        <ChatInterface />
      </div>
    </div>
  );
}

export default App;
