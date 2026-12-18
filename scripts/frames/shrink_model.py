"""Step 1 of 3: make the BiRefNet portrait model small enough to run in 4 GB of memory.

The published ONNX file spells out each deformable convolution as thousands of
gather operations. This swaps them for the native DeformConv operator.

Model: github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-portrait-epoch_150.onnx
Usage: python3 shrink_model.py <published.onnx> <smaller.onnx>
"""
import onnx,sys
from onnx import helper,numpy_helper
src,dst=sys.argv[1:3]
m=onnx.load(src);g=m.graph
prod={o:n for n in g.node for o in n.output}
init={i.name:i for i in g.initializer}
cl={}
for n in g.node:
    if '/atrous_conv' in n.name: cl.setdefault(n.name.split('/atrous_conv')[0]+'/atrous_conv',[]).append(n)
drop=set();new={}
for p,ns in cl.items():
    outs={o for n in ns for o in n.output}
    oc=[n for n in ns if n.name.endswith('offset_conv/Conv')][0]
    mul=prod[p+'/Mul_output_0'];conv=prod[p+'/Conv_output_0']
    ids={id(n) for n in ns}
    used=[o for o in outs if any(o in n.input for n in g.node if id(n) not in ids)]
    assert len(used)==1,used
    last=prod[used[0]];W=conv.input[1];k=init[W].dims[2]
    bias=''
    if last is not conv:
        assert last.op_type=='Add'
        b=[i for i in last.input if i!=conv.output[0]][0]
        chain=b
        while chain in prod and prod[chain].op_type!='Constant':
            chain=prod[chain].input[0]
        t=numpy_helper.to_array(prod[chain].attribute[0].t) if chain in prod else numpy_helper.to_array(init[chain])
        if t.size==1: t=t.reshape(-1).repeat(init[W].dims[0])
        if p==list(cl)[0]: print('bias',t.shape,abs(t).max())
        bias=p+'/dcn_bias';g.initializer.append(numpy_helper.from_array(t.reshape(-1).astype('float32'),bias))
    keep=set()
    st=[oc.output[0],mul.output[0]]
    while st:
        x=st.pop()
        if x in prod and id(prod[x]) in ids and id(prod[x]) not in keep:
            keep.add(id(prod[x]));st+=list(prod[x].input)
    drop|=ids-keep
    new[id(last)]=helper.make_node('DeformConv',[oc.input[0],W,oc.output[0],bias,mul.output[0]],[used[0]],name=p+'/DCN',kernel_shape=[k,k],pads=[k//2]*4,strides=[1,1],dilations=[1,1],group=1,offset_group=1)
nodes=[]
for n in g.node:
    if id(n) in new: nodes.append(new[id(n)])
    elif id(n) not in drop: nodes.append(n)
del g.node[:];g.node.extend(nodes)
del g.value_info[:]
for o in m.opset_import:
    if o.domain=='':o.version=19
m.ir_version=max(m.ir_version,9)
onnx.save(m,dst);print(len(nodes))
