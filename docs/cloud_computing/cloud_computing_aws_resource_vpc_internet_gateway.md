---
title: 【IT技術の知見】Internet Gateway
description: Internet Gatewayの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Internet Gateway

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### Internet Gateway とは

NAT 処理 (DNAT、SNAT) を実行し、パブリック IP アドレス (Amazon VPC 外の IP アドレス) とプライベート IP アドレス (Amazon VPC 内の IP アドレス) を相互変換する。

`1` 個のパブリック IP に対して、`1` 個のプライベート IP を紐付けられる。

つまり、Amazon VPC 内の複数のインスタンスからのリクエストを、複数のパブリック IP アドレスで送信する。

![internet-gateway_nat-gateway](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway.png)

> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)
> - https://docs.aws.amazon.com/vpc/latest/userguide/Amazon VPC_Internet_Gateway.html
> - [【図解/AWS】インターネットGWとNAT-GWの違い〜各メリット、パブリックサブネットとは〜 \| SEの道標](https://milestone-of-se.nesuke.com/sv-advanced/aws/internet-nat-gateway/)

<br>

## 02. 仕組み

### AWS リソースの連携例

パブリック IP アドレスを持つ Amazon EC2 は、Internet Gateway を経由して Amazon S3 のパブリックエンドポイントに接続する。

```mermaid
flowchart LR
    subgraph vpc["Amazon VPC"]
        n1("Amazon EC2")
    end
    n2("AWS Internet Gateway")
    n3("Amazon S3")

    n1 <-->|通信を転送する| n2
    n2 <-->|パブリックエンドポイントに接続する| n3
```

### DNAT 処理

Internet Gateway の DNAT 処理では、Amazon VPC 外からリクエストを受信し、その送信元 IP アドレスをプライベート IP アドレスに変換する。

AWS NAT Gateway からのリクエストであれば、送信元 IP アドレスを AWS NAT Gateway の Elastic IP アドレスに変換する。

一方で、宛先 IP アドレスや宛先ポート番号は変換しない。

> - [【図解/AWS】インターネットGWとNAT-GWの違い〜各メリット、パブリックサブネットとは〜 \| SEの道標](https://milestone-of-se.nesuke.com/sv-advanced/aws/internet-nat-gateway/)

<br>

### SNAT 処理

Internet Gateway の SNAT 処理では、Amazon VPC 内からリクエストを受信し、その送信元 IP アドレスをパブリック IP アドレスに変換する。

一方で、宛先 IP アドレスや宛先ポート番号は変換しない。

![internet-gateway_nat-gateway_snat](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway_snat.png)

> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する VPC モジュールを使用し、パブリックサブネットと Internet Gateway を作成する。

```terraform
module "vpc" {
  source  = "aws-ia/vpc/aws"
  version = "4.9.0"

  name       = "foo-vpc"
  cidr_block = "10.0.0.0/16"
  az_count   = 2

  subnets = {
    public = {
      netmask                   = 24
      nat_gateway_configuration = "none"
    }
  }
}
```

> - [aws-ia/vpc/aws (4.9.0) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/vpc/aws/4.9.0)
