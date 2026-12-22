const fs=require('fs'),assert=require('assert')
let dom={},window={scrollTo(){}},document={addEventListener(){},documentElement:{dataset:{},style:{setProperty(){}}},getElementById(k){return dom[k]??={value:'',style:{setProperty(){}},addEventListener(){},close(){this.open=false},showModal(){this.open=true}}}},matchMedia=()=>({matches:false}),localStorage={getItem(){},setItem(){}},confirm=()=>true;
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
eval(src + '\n' + fs.readFileSync('src/test.js','utf8'))
