"""Train a small exposure regressor on synthetic luminance distributions. No user images."""
import numpy as np,json
from sklearn.neural_network import MLPRegressor
rng=np.random.default_rng(791)
a=rng.uniform(.43,.58,(6000,1))
s=rng.uniform(.08,.3,(6000,1))
x=np.clip(rng.normal(a,s,(6000,160)),0,1)
gamma=rng.uniform(.48,2.25,(6000,1))
y=x**gamma
features=np.quantile(y,[.05,.25,.5,.75,.95],axis=1).T
target=np.clip(1/gamma[:,0],.72,1.28)
model=MLPRegressor(hidden_layer_sizes=(12,6),activation='tanh',solver='lbfgs',random_state=5,max_iter=450).fit(features[:5000],target[:5000])
pred=model.predict(features[5000:])
print('Synthetic holdout mean absolute gamma error',np.abs(pred-target[5000:]).mean(),'vs identity',np.abs(target[5000:]-1).mean())
layers=[[w.round(7).tolist(),b.round(7).tolist()] for w,b in zip(model.coefs_,model.intercepts_)]
open('web/exposure.js','w').write('const exposureNet='+json.dumps(layers,separators=(',',':'))+'\n')
