---
title: 【IT技術の知見】Transit Gateway
description: Transit Gatewayの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Transit Gateway

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### Transit Gateway とは

『多対多』の関係で、『異なる Amazon VPC 間』や『Amazon VPC と Direct Connect 間』の双方向通信を可能にする。

クラウドルーターとして働く。

Direct Connect がオンプレミスとの通信機能を持つため、Transit Gateway と Direct Connect を組み合わせれば、Amazon VPC とオンプレミスを接続できる。

![transit-gateway](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/transit-gateway.png)

> - [AWS Transit Gateway design best practices - Amazon VPC](https://docs.aws.amazon.com/vpc/latest/tgw/tgw-best-design-practices.html)
> - [AWS Transit Gatewayとは？特徴やユースケース、料金を解説 \| アシスト](https://www.ashisuto.co.jp/db_blog/article/aws-transitgateway.html)

### AWS 間

AWS 間の通信の場合、アプリケーションデータを自動的に暗号化する。

> - [What is AWS Transit Gateway for Amazon VPC? - Amazon VPC](https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Transit Gateway は、VPC アタッチメントで各 Amazon VPC のサブネットを指定し、4 つの VPC を接続する。

各 VPC では、異なる AZ にある 2 つのサブネットを 1 つの VPC アタッチメントで指定する。

```mermaid
flowchart LR
    subgraph vpc1["Amazon VPC x"]
        subgraph subnet1a["サブネット (a)"]
            n1("Amazon EC2")
        end
        subnet1b["サブネット (c)"]
    end
    subgraph vpc2["Amazon VPC y"]
        subgraph subnet2a["サブネット (a)"]
            n3("Amazon EC2")
        end
        subnet2b["サブネット (c)"]
    end
    n2("AWS Transit Gateway")
    subgraph vpc3["Amazon VPC z"]
        subgraph subnet3a["サブネット (a)"]
            n4("Amazon EC2")
        end
        subnet3b["サブネット (c)"]
    end
    subgraph vpc4["Amazon VPC w"]
        subgraph subnet4a["サブネット (a)"]
            n5("Amazon EC2")
        end
        subnet4b["サブネット (c)"]
    end

    subnet1a <-->|アタッチメントで接続する| n2
    subnet1b <-->|アタッチメントで接続する| n2
    subnet2a <-->|アタッチメントで接続する| n2
    subnet2b <-->|アタッチメントで接続する| n2
    n2 <-->|アタッチメントで接続する| subnet3a
    n2 <-->|アタッチメントで接続する| subnet3b
    n2 <-->|アタッチメントで接続する| subnet4a
    n2 <-->|アタッチメントで接続する| subnet4b
```

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する Hub and Spoke モジュールを使用し、Transit Gateway を作成する。

```terraform
module "transit_gateway" {
  source  = "aws-ia/network-hubandspoke/aws"
  version = "3.2.0"

  identifier = "foo"

  network_definition = {
    type  = "CIDR"
    value = "10.0.0.0/8"
  }

  transit_gateway_attributes = {
    name = "foo-transit-gateway"
  }
}
```

> - [aws-ia/network-hubandspoke/aws (3.2.0) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/network-hubandspoke/aws/3.2.0)
