// Distinct colour tracts of the blue-and-yellow macaw. All markings are
// evaluated on undeformed skin, on the coat as well as the individual down.
export const blueMacaw=String.raw`
    vec3 local17=birdLocal;
    float z17=local17.z,y17=local17.y,x17=abs(local17.x);
    float grain17=sin(local17.x*886.+z17*761.)*cos(y17*754.-z17*336.);
    float s17=max(raw.r,max(raw.b,raw.g));
    float white17=min(raw.r,min(raw.b,raw.g));
    float g17=clamp((s17+.013)*1.34,.035,1.5);
    float feet17=(1.-smoothstep(.061,.11,y17))*(1.-smoothstep(.079,.136,z17));
    feet17*=1.-smoothstep(.008,.044,raw.r-max(raw.g*1.34,raw.b*1.61));
    float cheeks17=(1.-smoothstep(.043,.061,length(vec2((z17+.163)*.95,y17-.538))));
    cheeks17*=smoothstep(.026,.04,x17)*smoothstep(.081,.24,white17);
    float bill17=(1.-smoothstep(-.204,-.184,z17))*(1.-smoothstep(.535,.553,y17));
    bill17*=1.-smoothstep(.035,.211,raw.r-raw.g*1.65);
    bill17=max(bill17, (1.-smoothstep(-.208,-.192,z17))*(1.-smoothstep(.532,.546,y17)));
    // Follow the edge of the folded manus over the breast, including the
    // shoulder patch. A slight feather-length variation keeps its rim soft.
    float upper17=smoothstep(.348,.431,y17);
    float band17=x17+.034*smoothstep(-.097,.054,z17);
    float rim17=.065+.074*(1.-smoothstep(.115,.254,y17))+.021*upper17;
    rim17+=.005*sin(y17*73.+z17*65.)+.002*grain17;
    float wing17=smoothstep(rim17-.008,rim17+.005,band17)*(1.-smoothstep(.402,.442,y17));
    wing17=max(wing17,smoothstep(.213,.246,z17+.368*y17+.056*x17));
    float painted17=smoothstep(.007,.076,max(raw.b-.55*raw.r,raw.g-.146*raw.r));
    wing17=max(wing17,painted17*smoothstep(.086,.128,y17)*(1.-smoothstep(.41,.47,y17)));
    wing17=max(wing17,painted17*smoothstep(.026,.092,z17));
    float tail17=smoothstep(.132,.222,z17);
    float nape17=smoothstep(-.098,-.085,z17-1.012*(.496-y17));
    nape17=max(nape17,smoothstep(.535,.554,y17));
    nape17=max(nape17,smoothstep(-.052,.028,z17)*smoothstep(.312,.431,y17));
    float blue17=smoothstep(.268,.729,max(max(nape17,wing17*(1.-molt)),tail17)+.016*grain17);
    float green17=smoothstep(.547,.585,y17)*(1.-smoothstep(-.19,-.137,z17));
    float cyan17=clamp(.163+.417*smoothstep(.104,.357,y17)-.354*tail17+.148*nape17+.075*grain17,0.,1.);
    vec3 azure17=mix(vec3(.0023,.039,.183),vec3(.003,.251,.583),cyan17);
    azure17=mix(azure17,vec3(.008,.353,.131),green17);
    float ink17=smoothstep(.533,.559,y17)*(1.-smoothstep(-.167,-.139,z17));
    azure17=mix(azure17,vec3(.011,.198,.108),ink17*.94);
    vec3 gold17=mix(vec3(.919,.362,.006),vec3(1.074,.653,.032),clamp(.464+grain17*.07-y17*.67+z17*.74,0.,1.));
    vec3 plum17=mix(gold17,azure17,blue17)*(g17+.096*smoothstep(.12,.36,s17));
    float bib17=1.-smoothstep(.094,.102,length(vec2((z17+.182)*1.01,(y17-.501)*1.194))+x17*.437+.0015*grain17);
    bib17*=1.-smoothstep(.487,.506,y17);
    vec3 black17=vec3(.018,.024,.028)*(.37+1.64*g17);
    plum17=mix(plum17,black17,bib17);
    plum17=mix(plum17,vec3(.026,.029,.03)*(.493+g17),smoothstep(.524,.537,y17)*(1.-smoothstep(.54,.548,y17))*(1.-smoothstep(-.201,-.184,z17)));
    if(cheeks17>.001){
       float arch17=(y17-.526)-(.011+.017*(.529-y17))*sin((z17+.185)*31.154)+.017*smoothstep(-.152,-.114,z17);
       arch17+=.001*sin(277.*z17+121.*y17)+.00047*sin(524.*z17-245.*y17);
       float sweep17=(arch17+.009)*99.+.037*grain17;
       float stripes17=abs(fract(sweep17)-.5);
       float shade17=(1.-smoothstep(.054,.132+.022*grain17,stripes17))*smoothstep(-.193,-.176,z17);
       shade17*=1.-smoothstep(.525,.541,y17);
       float markings=1.-.974*shade17;
       vec3 pale17=mix(raw*vec3(.973,1.,1.),vec3(.864,.859,.792),.288);
       plum17=mix(plum17,pale17*markings,cheeks17);
    }
    float throatEdge17=(1.-smoothstep(-.197,-.169,z17))*(1.-smoothstep(.526,.54,y17))*smoothstep(.436,.479,y17);
    float shaded17=1.-smoothstep(.064,.102,white17);
    bill17=max(bill17,throatEdge17*shaded17);
    float horn17=clamp(1.-smoothstep(-.227,-.201,z17),0.,1.);
    vec3 beak17=mix(vec3(.007,.009,.011),vec3(.048,.051,.059),smoothstep(.044,.553,raw.r)*(.71+.3*horn17));
    float fine17=.5+.5*sin(1183.*x17+1361.*z17-233.*y17+7.*grain17);
    float sheen17=smoothstep(.432,.521,y17)*smoothstep(.007,.022,x17);
    beak17*=.911+fine17*.134+.218*sheen17;
    plum17=mix(plum17,beak17,bill17);
    plum17=mix(plum17,raw,feet17);
    diffuseColor.rgb=plum17;
`
export function downAzure(fiber,molt){
 const m=fiber.material
 m.customProgramCacheKey=()=> 'macaw-filaments-17'
 m.onBeforeCompile=s=>{
   s.uniforms.molt=molt
   s.vertexShader='varying vec3 birdLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n birdLocal=position;')
   s.fragmentShader='varying vec3 birdLocal;uniform float molt;\n'+s.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\nvec3 raw=diffuseColor.rgb;\n'+blueMacaw)
 }
}
