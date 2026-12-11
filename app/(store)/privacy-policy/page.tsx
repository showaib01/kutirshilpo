import Legal from "../legal";
export default function Page() {
  return <Legal title="Privacy Policy" sections={[["What we collect","Your name, mobile number, email if given, delivery address, order and payment reference details, and messages you send."],["Why we use it","To process and deliver orders, run your account and answer you."],["Sharing","We share delivery details with couriers. We do not sell your information."],["Your choices","Contact us to ask for a correction or deletion of your information, subject to records we must keep."]]} />;
}
