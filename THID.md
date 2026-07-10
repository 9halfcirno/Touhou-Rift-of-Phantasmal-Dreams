## THID

**THID**是本引擎中表示资源, 定义等的特殊格式字符串, 一般包含了**命名空间**, **类型**, **标识符**

**thid**命名应该为以下格式
```text
<namespace>:<type>=<id>
```
THID的格式应满足: `^([a-zA-Z0-9_$]+)\:(?:([a-zA-Z0-9_$]+)\=)?(.+)$`

> 对于上下文明确了资源类型的场景(即使用thid的函数不检查`type`)时, `type`可省略
> 
> 不过不建议省略type, 以免造成理解问题
> 
> 若省略了type, 那么别忘了去掉 "=" !

### THID保留字符
为了便于解析, 以下字符不允许出现在`namespace`, `type`, `id`位(即便正则解析不会强制要求, 但为了便于理解和后续兼容, 最好遵守)
- `:`  该字符用于分割`namespace`和`type`(或`id`)
- `=`  该字符用于分割`type`和`id`
- `.`  该字符用于分割`id`的子标识符, 但不允许出现在`namespace`和`type`中


以下均为合法thid:
```
th:texture=baka/cirno
th:entity=character/reimu
mc:audio=bakabaka
```

## 实体组件系统
**component**和**system**均为对应类型的thid

- component: `<namespace>:component=<component_name>`
- system: `<namespace>:system=<system_name>`

引擎对这两个类型均已实现自动推断, type可省略

## 广播名
**broadcast**为类型为`broadcast`的thid
```text
<namespace>:broadcast=<broadcast_name>
```
为了避免命名冲突, 建议广播名要有足够的限定词

## 按键绑定
**keybind**为以`key`或`mouse`开头的固定格式字符串
```text
<type>:<id>
```
- type: `key`或`mouse`
- id: 按键的对应键值"event.key"/"event.button"的全小写字符串

组合键应使用`|`分隔, 例如`key:ctrl|shift|a`, 当然你也无法使用`|`作为按键的id, 因为它是保留字符