import heroImg from "../assets/home.png";

export default function Home() {
  return (
    <div className="page page--home">
      <div className="unity-welcome">
        <p className="unity-hero-welcome">Welcome to TEYA Connect — one family, one purpose.</p>
      </div>
      <div className="unity-hero">
        <img src={heroImg} alt="TEYA Connect — united in purpose" />
      </div>
    </div>
  );
}
