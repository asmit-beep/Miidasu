export type Article={id:number;title:string;slug:string;excerpt:string;content:string;status:"draft"|"published";meta_title:string;meta_description:string;category:string;author:string;cover_image_url:string;featured_on_homepage:boolean;read_time_minutes:number|null;published_at:string|null;updated_at:string;created_at:string};

export const AUTHORS=[
  {key:"nancy",name:"Nancy",bio:"Nancy contributes clear software research, comparison guides, and practical explanations for Miidasu readers."},
  {key:"editorial-team",name:"Editorial Team",bio:"The Miidasu Editorial Team researches and publishes practical explainers, comparisons, and perspectives on modern work, technology, and learning."}
] as const;
