import Icon from "@/components/Icon";
import styles from "./PageHeading.module.css";

function PawTrail({ side }: { side: "left" | "right" }) {
  return (
    <span aria-hidden="true" className={styles[side]}>
      {[0, 1, 2, 3].map((step) => (
        <span key={step} style={{ animationDelay: `${step * 85}ms` }}>
          <Icon name="paw" className="size-full" />
        </span>
      ))}
    </span>
  );
}

export default function PageHeading({ children }: { children: string }) {
  return (
    <h1 className={`page-heading ${styles.heading}`}>
      <PawTrail side="left" />
      {children}
      <PawTrail side="right" />
    </h1>
  );
}
