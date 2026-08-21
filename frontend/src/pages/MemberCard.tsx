import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, type MemberOut } from "../api";

interface DigitalIdResponse {
  member: MemberOut;
  qr_code: string;
}

export default function MemberCard() {
  const { id } = useParams();
  const [data, setData] = useState<DigitalIdResponse | null>(null);

  useEffect(() => {
    api.get<DigitalIdResponse>(`/members/${id}/digital-id`).then((res) => setData(res.data));
  }, [id]);

  if (!data) return <div className="page">Loading…</div>;

  const { member, qr_code } = data;

  return (
    <div className="page">
      <Link to="/members">← Back to members</Link>
      <div className="id-card">
        <div className="id-card-header">TEYA Digital Membership Card</div>
        <img className="id-qr" src={qr_code} alt="Membership QR code" />
        <div className="id-name">{member.full_name}</div>
        <div className="id-detail">{member.committee || "General Member"}</div>
        <div className="id-detail">Joined {member.joined_at}</div>
        <div className="id-public-id">{member.public_id}</div>
      </div>
    </div>
  );
}
