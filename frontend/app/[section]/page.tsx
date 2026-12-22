import View from "@/components/View";

export const dynamicParams = false;
export const generateStaticParams = () => ["chart", "history", "performance", "settings"].map((section) => ({ section }));

export default function Section({ params }: { params: { section: string } }) {
  return <View section={params.section} />;
}
